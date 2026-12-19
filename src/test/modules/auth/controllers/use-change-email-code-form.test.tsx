import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';

import { ApiError } from '@/data/datasource/api-error';
import { tokenStorage } from '@/data/datasource/token-storage';
import type { User } from '@/data/models/user';
import { meKeys } from '@/data/queries/me-keys';
import { useMeQuery } from '@/data/queries/use-me-query';
import { meRepository } from '@/data/repository/me-repository';
import {
  CODE_SPENT_MESSAGE,
  EMAIL_CHANGED_NOTICE,
  useChangeEmailCodeForm,
} from '@/modules/auth/controllers/use-change-email-code-form';
import { emailChangeDatasource } from '@/modules/auth/data/datasource/email-change-datasource';
import { CodeForm } from '@/modules/auth/presentation/components/CodeForm/CodeForm';
import { useSessionStore } from '@/store/use-session-store';
import { serviceUnavailableError, tooManyRequestsError, validationError } from '@/test/support/account';
import { BACK_LABEL, LocationProbe } from '@/test/support/location-probe';
import { expectNoSecretsInMutationCache } from '@/test/support/mutation-cache';
import { createTestClient } from '@/test/support/query-client';
import { customerUser, resetSession, tokenResponseDto } from '@/test/support/session';

vi.mock('@/modules/auth/data/datasource/email-change-datasource');

const NEW_EMAIL = 'nova@petapp.local';
const SENT_NOTICE = 'Se o e-mail estiver disponível, enviaremos um código para ele.';
const NEW_TOKENS = {
  ...tokenResponseDto,
  access_token: 'eyJhbGciOiJIUzI1NiJ9.novo.assinatura',
  refresh_token: 'kq9Zt0J3m2v6l8YbQe1wR4xTn7cPsHa5UuGdFiOjK2M',
};
const changedUser: User = { ...customerUser, email: NEW_EMAIL, isEmailVerified: true };

function Harness() {
  // Como o cartão do AccountLayout: um leitor do /me montado (é quem leva o queryFn para o refetch)
  useMeQuery({ isReader: true });
  const controller = useChangeEmailCodeForm();
  const { newEmail, notice, formError, submit, resend } = controller;
  return (
    <>
      <p>{newEmail}</p>
      {notice ? <p role="alert">{notice}</p> : null}
      {formError ? <p role="alert">{formError}</p> : null}
      <CodeForm
        codeField={controller.codeField}
        errors={controller.errors}
        isSubmitting={controller.isSubmitting}
        isResending={controller.isResending}
        isCoolingDown={controller.isCoolingDown}
        secondsLeft={controller.secondsLeft}
        resendAnnouncement={controller.resendAnnouncement}
        onSubmit={submit}
        onResend={resend}
        submitLabel="Confirmar"
      />
    </>
  );
}

function renderHarness(): QueryClient {
  const client = createTestClient();
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter
        initialEntries={[
          '/conta',
          '/conta/email',
          { pathname: '/conta/email/codigo', state: { newEmail: NEW_EMAIL, notice: SENT_NOTICE } },
        ]}
        initialIndex={2}
      >
        <Routes>
          <Route path="/conta" element={<h1>Conta</h1>} />
          <Route path="/conta/email" element={<h1>Alterar e-mail</h1>} />
          <Route path="/conta/email/codigo" element={<Harness />} />
        </Routes>
        <LocationProbe />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return client;
}

const box = (position: number) => screen.getByRole('textbox', { name: `Dígito ${position} de 6` });
const locationState = () => JSON.parse(screen.getByTestId('location-state').textContent ?? 'null') as unknown;

describe('useChangeEmailCodeForm', () => {
  beforeEach(async () => {
    await resetSession();
    useSessionStore.getState().setSession('access-1');
    await tokenStorage.saveRefreshToken('refresh-1');
  });

  it('mostra o novo e-mail e o aviso do passo 1; o reenvio comeca em espera', () => {
    renderHarness();

    expect(screen.getByText(NEW_EMAIL)).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(SENT_NOTICE);
    expect(screen.getByRole('button', { name: 'Reenviar código em 1:00' })).toBeDisabled();
  });

  it('codigo certo: sessao nova, /me refeito ANTES de sair, Conta com o aviso (replace) e nada de segredo', async () => {
    vi.mocked(emailChangeDatasource.confirm).mockResolvedValue(NEW_TOKENS);
    let resolveMe: (user: User) => void = () => undefined;
    const get = vi.spyOn(meRepository, 'get').mockImplementation(
      () =>
        new Promise((done) => {
          resolveMe = done;
        }),
    );
    const statuses: string[] = [];
    const unsubscribe = useSessionStore.subscribe((state) => statuses.push(state.status));
    const client = renderHarness();
    const user = userEvent.setup();

    await user.keyboard('012345');

    await waitFor(() => expect(get).toHaveBeenCalledTimes(1));
    expect(emailChangeDatasource.confirm).toHaveBeenCalledWith({ code: '012345' });
    expect(useSessionStore.getState()).toMatchObject({ status: 'authenticated', accessToken: NEW_TOKENS.access_token });
    expect(await tokenStorage.getRefreshToken()).toBe(NEW_TOKENS.refresh_token);
    // Ainda no código enquanto o /me novo não chega
    expect(screen.getByTestId('pathname')).toHaveTextContent('/conta/email/codigo');

    await act(async () => resolveMe(changedUser));

    expect(await screen.findByRole('heading', { name: 'Conta' })).toBeInTheDocument();
    expect(client.getQueryData<User>(meKeys.detail())).toMatchObject({ email: NEW_EMAIL, isEmailVerified: true });
    expect(locationState()).toEqual({ notice: EMAIL_CHANGED_NOTICE });
    expect(statuses.every((status) => status === 'authenticated')).toBe(true);
    await expectNoSecretsInMutationCache(client);
    unsubscribe();
    get.mockRestore();

    // Voltar não reabre o código gasto
    await user.click(screen.getByRole('button', { name: BACK_LABEL }));
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/conta\/email$/);
  });

  it('/me falhando depois do sucesso: vai para a Conta assim mesmo', async () => {
    vi.mocked(emailChangeDatasource.confirm).mockResolvedValue(NEW_TOKENS);
    const get = vi.spyOn(meRepository, 'get').mockRejectedValue(new Error('falha'));
    renderHarness();

    await userEvent.keyboard('012345');

    expect(await screen.findByRole('heading', { name: 'Conta' })).toBeInTheDocument();
    expect(get).toHaveBeenCalled();
    get.mockRestore();
  });

  it('codigo errado (400 INVALID_VERIFICATION_CODE): caixas limpas, foco na primeira com a mensagem; sessao intacta', async () => {
    vi.mocked(emailChangeDatasource.confirm).mockRejectedValue(
      new ApiError({ status: 400, code: 'INVALID_VERIFICATION_CODE', message: 'Código inválido ou expirado.' }),
    );
    const client = renderHarness();

    await userEvent.keyboard('123456');

    expect(await screen.findByText('Código inválido ou expirado.')).toBeInTheDocument();
    expect(box(1)).toHaveFocus();
    expect(box(1)).toHaveValue('');
    expect(box(6)).toHaveValue('');
    expect(box(1)).toHaveAccessibleDescription('Código inválido ou expirado.');
    expect(screen.getByTestId('pathname')).toHaveTextContent('/conta/email/codigo');
    expect(useSessionStore.getState().accessToken).toBe('access-1');
    await expectNoSecretsInMutationCache(client);
  });

  it('422 code vai para o campo; 429 mostra a espera no alerta', async () => {
    vi.mocked(emailChangeDatasource.confirm)
      .mockRejectedValueOnce(validationError([{ field: 'code', message: 'O código deve ter 6 dígitos.' }]))
      .mockRejectedValueOnce(tooManyRequestsError());
    const client = renderHarness();
    const user = userEvent.setup();

    await user.keyboard('123456');
    expect(await screen.findByText('O código deve ter 6 dígitos.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Confirmar' }));
    expect(await screen.findByText('Muitas tentativas. Tente novamente em 15 min.')).toBeInTheDocument();
    expect(screen.getByTestId('pathname')).toHaveTextContent('/conta/email/codigo');
    await expectNoSecretsInMutationCache(client);
  });

  it.each([
    [
      '409 EMAIL_ALREADY_IN_USE',
      new ApiError({ status: 409, code: 'EMAIL_ALREADY_IN_USE', message: 'Este e-mail já está em uso.' }),
      'Este e-mail já está em uso.',
    ],
    ['503 (codigo gasto)', serviceUnavailableError(), CODE_SPENT_MESSAGE],
  ])('%s: volta ao passo 1 (replace) so com a mensagem', async (_, error, message) => {
    vi.mocked(emailChangeDatasource.confirm).mockRejectedValue(error);
    const client = renderHarness();

    await userEvent.keyboard('123456');

    expect(await screen.findByRole('heading', { name: 'Alterar e-mail' })).toBeInTheDocument();
    expect(locationState()).toEqual({ errorMessage: message });
    expect(useSessionStore.getState().accessToken).toBe('access-1');
    await expectNoSecretsInMutationCache(client);

    // replace: o código saiu do histórico (Voltar leva ao passo 1 anterior, depois à Conta)
    await userEvent.click(screen.getByRole('button', { name: BACK_LABEL }));
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/conta\/email$/);
    await userEvent.click(screen.getByRole('button', { name: BACK_LABEL }));
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/conta$/);
  });

  it('reenviar: aviso do 202 no lugar do anterior e espera de 60 s de novo (anunciada ao liberar)', async () => {
    vi.mocked(emailChangeDatasource.resend).mockResolvedValue({ message: 'Se houver uma troca de e-mail pendente, enviaremos um novo código.' });
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'], now: 0 });
    try {
      const client = renderHarness();
      const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) });
      await act(() => vi.advanceTimersByTimeAsync(61_000));
      expect(screen.getByRole('status')).toHaveTextContent('Você já pode reenviar o código.');

      await user.click(screen.getByRole('button', { name: 'Reenviar código' }));

      expect(await screen.findByText('Se houver uma troca de e-mail pendente, enviaremos um novo código.')).toBeInTheDocument();
      expect(screen.queryByText(SENT_NOTICE)).not.toBeInTheDocument();
      expect(emailChangeDatasource.resend).toHaveBeenCalledTimes(1);
      await waitFor(() => expect(screen.getByRole('button', { name: 'Reenviar código em 1:00' })).toBeDisabled());
      await expectNoSecretsInMutationCache(client);
    } finally {
      vi.useRealTimers();
    }
  });

  it('503 no reenvio: alerta e a pagina continua no codigo', async () => {
    vi.mocked(emailChangeDatasource.resend).mockRejectedValue(serviceUnavailableError());
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'], now: 0 });
    try {
      renderHarness();
      const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) });
      await act(() => vi.advanceTimersByTimeAsync(61_000));

      await user.click(screen.getByRole('button', { name: 'Reenviar código' }));

      expect(await screen.findByText('Serviço indisponível no momento. Tente novamente em 1 s.')).toBeInTheDocument();
      expect(screen.getByTestId('pathname')).toHaveTextContent('/conta/email/codigo');
    } finally {
      vi.useRealTimers();
    }
  });
});

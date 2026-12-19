import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router';

import { ApiError } from '@/data/datasource/api-error';
import {
  INVALID_RESET_NOTICE,
  PASSWORD_CHANGED_NOTICE,
  useNewPasswordForm,
} from '@/modules/auth/controllers/use-new-password-form';
import type { PasswordResetFlowContext, PasswordResetGrant } from '@/modules/auth/controllers/use-password-reset-flow';
import { authApiRepository } from '@/modules/auth/data/repository/auth-api-repository';
import { NewPasswordForm } from '@/modules/auth/presentation/components/NewPasswordForm/NewPasswordForm';
import { LocationProbe } from '@/test/support/location-probe';
import { expectNoSecretsInMutationCache } from '@/test/support/mutation-cache';
import { createTestClient } from '@/test/support/query-client';

vi.mock('@/modules/auth/data/repository/auth-api-repository');

const NOW = 1_000_000;
const grant: PasswordResetGrant = { email: 'ana@petapp.local', resetToken: 'token-1', expiresAt: NOW + 600_000 };

function Harness({ now }: { now: () => number }) {
  const { hasGrant, formError, submit, ...form } = useNewPasswordForm({ now });
  return (
    <>
      <p>{hasGrant ? 'com concessão' : 'sem concessão'}</p>
      {formError ? <p role="alert">{formError}</p> : null}
      <NewPasswordForm {...form} onSubmit={submit} />
    </>
  );
}

function renderHarness({ now = () => NOW, flowGrant = grant }: { now?: () => number; flowGrant?: PasswordResetGrant | null } = {}) {
  const client = createTestClient();
  const context: PasswordResetFlowContext = { grant: flowGrant, setGrant: vi.fn(), clearGrant: vi.fn() };
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/esqueci-senha/nova-senha']}>
        <Routes>
          <Route element={<Outlet context={context} />}>
            <Route path="/esqueci-senha" element={<h1>Recuperar senha</h1>} />
            <Route path="/esqueci-senha/nova-senha" element={<Harness now={now} />} />
          </Route>
          <Route path="/entrar" element={<h1>Entrar</h1>} />
        </Routes>
        <LocationProbe />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { client, context };
}

async function fill(password: string, confirmation = password) {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Nova senha'), password);
  await user.type(screen.getByLabelText('Confirmar nova senha'), confirmation);
  await user.click(screen.getByRole('button', { name: 'Salvar nova senha' }));
  return user;
}

const locationState = () => JSON.parse(screen.getByTestId('location-state').textContent ?? 'null') as unknown;

describe('useNewPasswordForm', () => {
  it('valida as senhas sem rede (vazias, tamanho bruto e diferentes)', async () => {
    renderHarness();
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Salvar nova senha' }));
    expect(screen.getByLabelText('Nova senha')).toHaveAccessibleDescription('Informe a nova senha.');
    expect(screen.getByLabelText('Confirmar nova senha')).toHaveAccessibleDescription('Confirme a nova senha.');
    expect(screen.getByLabelText('Nova senha')).toHaveFocus();

    await user.type(screen.getByLabelText('Nova senha'), ' 1234');
    await user.type(screen.getByLabelText('Confirmar nova senha'), 'x');
    await user.click(screen.getByRole('button', { name: 'Salvar nova senha' }));
    expect(screen.getByLabelText('Nova senha')).toHaveAccessibleDescription('A senha deve ter entre 6 e 128 caracteres.');
    expect(screen.getByLabelText('Confirmar nova senha')).toHaveAccessibleDescription('As senhas não conferem.');
    expect(authApiRepository.confirmPasswordReset).not.toHaveBeenCalled();
  });

  it('204 volta para Entrar (substituindo) com e-mail e aviso, limpa a concessao e o cache', async () => {
    vi.mocked(authApiRepository.confirmPasswordReset).mockResolvedValue();
    const { client, context } = renderHarness();

    await fill(' nova senha ');

    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
    expect(authApiRepository.confirmPasswordReset).toHaveBeenCalledWith({
      resetToken: 'token-1',
      newPassword: ' nova senha ',
      newPasswordConfirmation: ' nova senha ',
    });
    expect(locationState()).toEqual({ email: 'ana@petapp.local', notice: PASSWORD_CHANGED_NOTICE });
    expect(context.clearGrant).toHaveBeenCalled();
    await expectNoSecretsInMutationCache(client);
  });

  it('envio duplo manda uma requisicao so', async () => {
    let resolveConfirm: () => void = () => {};
    vi.mocked(authApiRepository.confirmPasswordReset).mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveConfirm = resolve;
        }),
    );
    renderHarness();
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Nova senha'), 'nova-senha');
    await user.type(screen.getByLabelText('Confirmar nova senha'), 'nova-senha');
    const form = screen.getByRole('button', { name: 'Salvar nova senha' }).closest('form') as HTMLFormElement;

    fireEvent.submit(form);
    fireEvent.submit(form);
    await waitFor(() => expect(authApiRepository.confirmPasswordReset).toHaveBeenCalledTimes(1));
    resolveConfirm();

    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
    expect(authApiRepository.confirmPasswordReset).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['400 INVALID_RESET_TOKEN', new ApiError({ status: 400, code: 'INVALID_RESET_TOKEN', message: 'Token inválido.' })],
    [
      '422 so no reset_token',
      new ApiError({
        status: 422,
        code: 'VALIDATION_ERROR',
        message: 'Dados inválidos.',
        details: [{ field: 'reset_token', message: 'Token de redefinição inválido.' }],
      }),
    ],
  ])('%s recomeca pela etapa 1 com e-mail e aviso', async (_case, error) => {
    vi.mocked(authApiRepository.confirmPasswordReset).mockRejectedValue(error);
    const { client, context } = renderHarness();

    await fill('nova-senha');

    expect(await screen.findByRole('heading', { name: 'Recuperar senha' })).toBeInTheDocument();
    expect(locationState()).toEqual({ email: 'ana@petapp.local', notice: INVALID_RESET_NOTICE });
    expect(context.clearGrant).toHaveBeenCalled();
    await expectNoSecretsInMutationCache(client);
  });

  it('concessao vencida no navegador recomeca sem requisicao', async () => {
    renderHarness({ now: () => grant.expiresAt });

    await fill('nova-senha');

    expect(await screen.findByRole('heading', { name: 'Recuperar senha' })).toBeInTheDocument();
    expect(locationState()).toEqual({ email: 'ana@petapp.local', notice: INVALID_RESET_NOTICE });
    expect(authApiRepository.confirmPasswordReset).not.toHaveBeenCalled();
  });

  it('422 nas senhas vai para os campos e foca o primeiro', async () => {
    vi.mocked(authApiRepository.confirmPasswordReset).mockRejectedValue(
      new ApiError({
        status: 422,
        code: 'VALIDATION_ERROR',
        message: 'Dados inválidos.',
        details: [
          { field: 'new_password_confirmation', message: 'As senhas não conferem.' },
          { field: 'new_password', message: 'A senha deve ter entre 6 e 128 caracteres.' },
        ],
      }),
    );
    const { client } = renderHarness();

    await fill('nova-senha');

    await waitFor(() => expect(screen.getByLabelText('Nova senha')).toHaveFocus());
    expect(screen.getByLabelText('Nova senha')).toHaveAccessibleDescription('A senha deve ter entre 6 e 128 caracteres.');
    expect(screen.getByLabelText('Confirmar nova senha')).toHaveAccessibleDescription('As senhas não conferem.');
    expect(screen.getByTestId('pathname')).toHaveTextContent('/esqueci-senha/nova-senha');
    await expectNoSecretsInMutationCache(client);
  });

  it('503 mostra o alerta geral, fica na etapa e mantem a concessao', async () => {
    vi.mocked(authApiRepository.confirmPasswordReset).mockRejectedValue(
      new ApiError({ status: 503, code: 'SERVICE_UNAVAILABLE', message: 'Serviço indisponível.', retryAfterSeconds: 5 }),
    );
    const { client, context } = renderHarness();

    await fill('nova-senha');

    expect(await screen.findByRole('alert')).toHaveTextContent('Serviço indisponível. Tente novamente em 5 s.');
    expect(screen.getByTestId('pathname')).toHaveTextContent('/esqueci-senha/nova-senha');
    expect(context.clearGrant).not.toHaveBeenCalled();
    await expectNoSecretsInMutationCache(client);
  });

  it('o campo oculto de usuario leva o e-mail para o gerenciador de senhas', () => {
    renderHarness();

    const username = document.querySelector('input[autocomplete="username"]');
    expect(username).toHaveValue('ana@petapp.local');
    expect(username).not.toBeVisible();
  });

  it('sem concessao ao montar (recarregou) avisa a pagina', () => {
    renderHarness({ flowGrant: null });

    expect(screen.getByText('sem concessão')).toBeInTheDocument();
  });
});

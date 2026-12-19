import { QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router';

import { ApiError } from '@/data/datasource/api-error';
import type { PasswordResetFlowContext } from '@/modules/auth/controllers/use-password-reset-flow';
import { useResetCodeForm } from '@/modules/auth/controllers/use-reset-code-form';
import { authApiRepository } from '@/modules/auth/data/repository/auth-api-repository';
import { CodeForm } from '@/modules/auth/presentation/components/CodeForm/CodeForm';
import { BACK_LABEL, LocationProbe } from '@/test/support/location-probe';
import { expectNoSecretsInMutationCache } from '@/test/support/mutation-cache';
import { createTestClient } from '@/test/support/query-client';

vi.mock('@/modules/auth/data/repository/auth-api-repository');

function Harness() {
  const { email, notice, formError, submit, resend, ...form } = useResetCodeForm();
  return (
    <>
      <p>{email}</p>
      {notice ? <p role="alert">{notice}</p> : null}
      {formError ? <p role="alert">{formError}</p> : null}
      <CodeForm {...form} onSubmit={submit} onResend={resend} submitLabel="Verificar código" />
    </>
  );
}

function renderHarness() {
  const client = createTestClient();
  const context: PasswordResetFlowContext = { grant: null, setGrant: vi.fn(), clearGrant: vi.fn() };
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter
        initialEntries={[
          '/esqueci-senha',
          { pathname: '/esqueci-senha/codigo', state: { email: 'ana@petapp.local', notice: 'Enviamos um código.' } },
        ]}
        initialIndex={1}
      >
        <Routes>
          <Route element={<Outlet context={context} />}>
            <Route path="/esqueci-senha" element={<h1>Recuperar senha</h1>} />
            <Route path="/esqueci-senha/codigo" element={<Harness />} />
            <Route path="/esqueci-senha/nova-senha" element={<h1>Nova senha</h1>} />
          </Route>
        </Routes>
        <LocationProbe />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { client, context };
}

const box = (position: number) => screen.getByRole('textbox', { name: `Dígito ${position} de 6` });

describe('useResetCodeForm', () => {
  it('mostra o e-mail e o aviso da etapa anterior; o reenvio comeca em espera', () => {
    renderHarness();

    expect(screen.getByText('ana@petapp.local')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Enviamos um código.');
    expect(screen.getByRole('button', { name: 'Reenviar código em 1:00' })).toBeDisabled();
  });

  it('codigo certo guarda a concessao no fluxo e substitui a etapa (Voltar nao reabre o codigo)', async () => {
    vi.mocked(authApiRepository.verifyResetCode).mockResolvedValue({ resetToken: 'token-1', expiresAt: 600_000 });
    const { client, context } = renderHarness();
    const user = userEvent.setup();

    await user.keyboard('012345');

    expect(await screen.findByRole('heading', { name: 'Nova senha' })).toBeInTheDocument();
    expect(authApiRepository.verifyResetCode).toHaveBeenCalledWith({ email: 'ana@petapp.local', code: '012345' });
    expect(context.setGrant).toHaveBeenCalledWith({ email: 'ana@petapp.local', resetToken: 'token-1', expiresAt: 600_000 });
    // Nada de segredo no estado de navegação
    expect(screen.getByTestId('location-state')).toHaveTextContent('null');
    await expectNoSecretsInMutationCache(client);

    await user.click(screen.getByRole('button', { name: BACK_LABEL }));
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/esqueci-senha$/);
  });

  it('codigo errado (400 INVALID_VERIFICATION_CODE) vai para o campo e o foco volta', async () => {
    vi.mocked(authApiRepository.verifyResetCode).mockRejectedValue(
      new ApiError({ status: 400, code: 'INVALID_VERIFICATION_CODE', message: 'Código inválido ou expirado.' }),
    );
    const { client, context } = renderHarness();
    const user = userEvent.setup();

    await user.keyboard('123456');

    expect(await screen.findByText('Código inválido ou expirado.')).toBeInTheDocument();
    expect(box(1)).toHaveFocus();
    expect(box(1)).toHaveAccessibleDescription('Código inválido ou expirado.');
    expect(context.setGrant).not.toHaveBeenCalled();
    expect(screen.getByTestId('pathname')).toHaveTextContent('/esqueci-senha/codigo');
    await expectNoSecretsInMutationCache(client);
  });

  it('429 no envio mostra a espera; 503 mostra o alerta e fica na etapa', async () => {
    vi.mocked(authApiRepository.verifyResetCode)
      .mockRejectedValueOnce(
        new ApiError({ status: 429, code: 'TOO_MANY_REQUESTS', message: 'Muitas tentativas.', retryAfterSeconds: 900 }),
      )
      .mockRejectedValueOnce(new ApiError({ status: 503, code: 'SERVICE_UNAVAILABLE', message: 'Tente de novo.' }));
    renderHarness();
    const user = userEvent.setup();

    await user.keyboard('123456');
    expect(await screen.findByText('Muitas tentativas. Tente novamente em 15 min.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Verificar código' }));
    expect(await screen.findByText('Tente de novo.')).toBeInTheDocument();
    expect(screen.getByTestId('pathname')).toHaveTextContent('/esqueci-senha/codigo');
  });

  it('reenviar pede um novo codigo, mostra o novo aviso e volta a esperar 60 s', async () => {
    vi.mocked(authApiRepository.requestPasswordReset).mockResolvedValue('Novo código enviado.');
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'], now: 0 });
    try {
      const { client } = renderHarness();
      const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) });
      await act(() => vi.advanceTimersByTimeAsync(61_000));
      expect(screen.getByRole('status')).toHaveTextContent('Você já pode reenviar o código.');

      await user.click(screen.getByRole('button', { name: 'Reenviar código' }));

      expect(await screen.findByText('Novo código enviado.')).toBeInTheDocument();
      expect(authApiRepository.requestPasswordReset).toHaveBeenCalledWith('ana@petapp.local');
      await waitFor(() => expect(screen.getByRole('button', { name: 'Reenviar código em 1:00' })).toBeDisabled());
      await expectNoSecretsInMutationCache(client);
    } finally {
      vi.useRealTimers();
    }
  });

  it('429 no reenvio trava o botao pelo Retry-After', async () => {
    vi.mocked(authApiRepository.requestPasswordReset).mockRejectedValue(
      new ApiError({ status: 429, code: 'TOO_MANY_REQUESTS', message: 'Muitas tentativas.', retryAfterSeconds: 30 }),
    );
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'], now: 0 });
    try {
      renderHarness();
      const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) });
      await act(() => vi.advanceTimersByTimeAsync(61_000));

      await user.click(screen.getByRole('button', { name: 'Reenviar código' }));

      expect(await screen.findByText('Muitas tentativas. Tente novamente em 30 s.')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Reenviar código em 0:30' })).toBeDisabled();
    } finally {
      vi.useRealTimers();
    }
  });
});

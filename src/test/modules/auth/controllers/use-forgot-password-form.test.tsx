import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';

import { ApiError } from '@/data/datasource/api-error';
import { readPasswordResetState, useForgotPasswordForm } from '@/modules/auth/controllers/use-forgot-password-form';
import { authApiRepository } from '@/modules/auth/data/repository/auth-api-repository';
import { ForgotPasswordForm } from '@/modules/auth/presentation/components/ForgotPasswordForm/ForgotPasswordForm';
import { LocationProbe } from '@/test/support/location-probe';
import { expectNoSecretsInMutationCache } from '@/test/support/mutation-cache';
import { createTestClient } from '@/test/support/query-client';

vi.mock('@/modules/auth/data/repository/auth-api-repository');

function Harness() {
  const { notice, formError, submit, ...form } = useForgotPasswordForm();
  return (
    <>
      {notice ? <p role="alert">{notice}</p> : null}
      {formError ? <p role="alert">{formError}</p> : null}
      <ForgotPasswordForm {...form} onSubmit={submit} />
    </>
  );
}

function renderHarness(state: unknown = null) {
  const client = createTestClient();
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[{ pathname: '/esqueci-senha', state }]}>
        <Routes>
          <Route path="/esqueci-senha" element={<Harness />} />
          <Route path="/esqueci-senha/codigo" element={<h1>Código</h1>} />
        </Routes>
        <LocationProbe />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return client;
}

const send = () => screen.getByRole('button', { name: 'Enviar código' });

describe('useForgotPasswordForm', () => {
  it('valida o e-mail sem rede e foca o campo', async () => {
    renderHarness();
    const user = userEvent.setup();

    await user.click(send());
    expect(screen.getByLabelText('E-mail')).toHaveAccessibleDescription('Informe o e-mail.');
    expect(screen.getByLabelText('E-mail')).toHaveFocus();

    await user.type(screen.getByLabelText('E-mail'), 'abc');
    await user.click(send());
    expect(await screen.findByText('Informe um e-mail válido.')).toBeInTheDocument();
    expect(authApiRepository.requestPasswordReset).not.toHaveBeenCalled();
  });

  it('apara o e-mail, envia uma vez (duplo envio) e abre o codigo com e-mail e aviso do 202', async () => {
    let resolveRequest: (message: string) => void = () => {};
    vi.mocked(authApiRepository.requestPasswordReset).mockImplementation(
      () =>
        new Promise<string>((resolve) => {
          resolveRequest = resolve;
        }),
    );
    const client = renderHarness();
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('E-mail'), '  ana@petapp.local ');
    const form = send().closest('form') as HTMLFormElement;
    fireEvent.submit(form);
    fireEvent.submit(form);
    await waitFor(() => expect(authApiRepository.requestPasswordReset).toHaveBeenCalledTimes(1));
    resolveRequest('Se o e-mail estiver cadastrado, enviaremos um código.');

    expect(await screen.findByRole('heading', { name: 'Código' })).toBeInTheDocument();
    expect(authApiRepository.requestPasswordReset).toHaveBeenCalledWith('ana@petapp.local');
    expect(screen.getByTestId('pathname')).toHaveTextContent('/esqueci-senha/codigo');
    expect(JSON.parse(screen.getByTestId('location-state').textContent ?? '')).toEqual({
      email: 'ana@petapp.local',
      notice: 'Se o e-mail estiver cadastrado, enviaremos um código.',
    });
    await expectNoSecretsInMutationCache(client);
  });

  it('422 no e-mail vai para o campo e recebe o foco', async () => {
    vi.mocked(authApiRepository.requestPasswordReset).mockRejectedValue(
      new ApiError({
        status: 422,
        code: 'VALIDATION_ERROR',
        message: 'Dados inválidos.',
        details: [{ field: 'email', message: 'E-mail inválido.' }],
      }),
    );
    const client = renderHarness();
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('E-mail'), 'ana@petapp.local');
    await user.click(send());

    await waitFor(() => expect(screen.getByLabelText('E-mail')).toHaveAccessibleDescription('E-mail inválido.'));
    expect(screen.getByLabelText('E-mail')).toHaveFocus();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await expectNoSecretsInMutationCache(client);
  });

  it('429 mostra a mensagem geral com a espera', async () => {
    vi.mocked(authApiRepository.requestPasswordReset).mockRejectedValue(
      new ApiError({ status: 429, code: 'TOO_MANY_REQUESTS', message: 'Muitas tentativas.', retryAfterSeconds: 120 }),
    );
    renderHarness();
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('E-mail'), 'ana@petapp.local');
    await user.click(send());

    expect(await screen.findByRole('alert')).toHaveTextContent('Muitas tentativas. Tente novamente em 2 min.');
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/esqueci-senha$/);
  });

  it('preenche o e-mail e mostra o aviso vindo da navegacao; o aviso some ao enviar', async () => {
    vi.mocked(authApiRepository.requestPasswordReset).mockRejectedValue(
      new ApiError({ status: 503, code: 'SERVICE_UNAVAILABLE', message: 'Serviço indisponível.' }),
    );
    renderHarness({ email: 'ana@petapp.local', notice: 'Link de redefinição inválido.' });
    const user = userEvent.setup();

    expect(screen.getByLabelText('E-mail')).toHaveValue('ana@petapp.local');
    expect(screen.getByRole('alert')).toHaveTextContent('Link de redefinição inválido.');

    await user.click(send());

    expect(await screen.findByRole('alert')).toHaveTextContent('Serviço indisponível.');
    expect(screen.queryByText('Link de redefinição inválido.')).not.toBeInTheDocument();
  });
});

describe('readPasswordResetState', () => {
  it('le so textos nao vazios', () => {
    expect(readPasswordResetState(null)).toEqual({});
    expect(readPasswordResetState({ email: 1, notice: '' })).toEqual({ email: undefined, notice: undefined });
    expect(readPasswordResetState({ email: 'a@b.co', notice: 'x', resetToken: 't' })).toEqual({
      email: 'a@b.co',
      notice: 'x',
    });
  });
});

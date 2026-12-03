import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';

import { ApiError } from '@/data/datasource/api-error';
import { authApiRepository } from '@/modules/auth/data/repository/auth-api-repository';
import { VerifyEmailPage } from '@/modules/auth/presentation/pages/VerifyEmailPage/VerifyEmailPage';
import { createTestClient } from '@/test/support/query-client';
import { renderWithProviders } from '@/test/support/render-with-providers';
import { customerUser, seedMe, unverifiedUser } from '@/test/support/session';

vi.mock('@/modules/auth/data/repository/auth-api-repository');

function renderPage({ codeJustSent = false, user = unverifiedUser } = {}) {
  const client = createTestClient();
  seedMe(client, user);
  renderWithProviders(
    <Routes>
      <Route path="/confirmar-email" element={<VerifyEmailPage />} />
      <Route path="/" element={<h1>Início</h1>} />
    </Routes>,
    { client, route: { pathname: '/confirmar-email', state: codeJustSent ? { codeJustSent: true } : null } },
  );
  return client;
}

describe('VerifyEmailPage', () => {
  it('mostra o e-mail do /me, o campo do codigo e a dica de tentativas', () => {
    renderPage();

    expect(screen.getByRole('heading', { level: 1, name: 'Confirmar e-mail' })).toBeInTheDocument();
    expect(screen.getByText('cliente@petapp.local')).toBeInTheDocument();
    expect(screen.getByLabelText('Código')).toHaveFocus();
    expect(screen.getByText('Depois de 5 tentativas erradas, peça um novo código.')).toBeInTheDocument();
  });

  it('logo apos o cadastro o reenvio comeca em espera; aberto pelo Inicio ja vem liberado', () => {
    renderPage({ codeJustSent: true });
    expect(screen.getByRole('button', { name: 'Reenviar código em 1:00' })).toBeDisabled();
  });

  it('valida o codigo sem rede', async () => {
    renderPage();
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Código'), '123');
    await user.click(screen.getByRole('button', { name: 'Confirmar' }));

    expect(await screen.findByText('O código deve ter 6 dígitos.')).toBeInTheDocument();
    expect(authApiRepository.confirmEmail).not.toHaveBeenCalled();
  });

  it('confirma o codigo normalizado, refaz o /me e mostra o sucesso', async () => {
    vi.mocked(authApiRepository.confirmEmail).mockResolvedValue();
    const client = renderPage();
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Código'), ' 012 345');
    await user.click(screen.getByRole('button', { name: 'Confirmar' }));

    expect(await screen.findByText('E-mail confirmado.')).toBeInTheDocument();
    expect(authApiRepository.confirmEmail).toHaveBeenCalledWith({ email: 'cliente@petapp.local', code: '012345' });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['me'] });

    await user.click(screen.getByRole('button', { name: 'Ir para o início' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Início' })).toBeInTheDocument();
  });

  it('codigo errado aparece no campo', async () => {
    vi.mocked(authApiRepository.confirmEmail).mockRejectedValue(
      new ApiError({ status: 422, code: 'INVALID_VERIFICATION_CODE', message: 'Código inválido ou expirado.' }),
    );
    renderPage();
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Código'), '123456');
    await user.click(screen.getByRole('button', { name: 'Confirmar' }));

    expect(await screen.findByText('Código inválido ou expirado.')).toBeInTheDocument();
    expect(screen.getByLabelText('Código')).toHaveAttribute('aria-invalid', 'true');
  });

  it('reenviar mostra a mensagem e volta a esperar 60 s', async () => {
    vi.mocked(authApiRepository.resendVerificationCode).mockResolvedValue('Enviamos um novo código.');
    renderPage();
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Reenviar código' }));

    expect(await screen.findByText('Enviamos um novo código.')).toBeInTheDocument();
    expect(authApiRepository.resendVerificationCode).toHaveBeenCalledWith('cliente@petapp.local');
    await waitFor(() => expect(screen.getByRole('button', { name: 'Reenviar código em 1:00' })).toBeDisabled());
  });

  it('429 no reenvio mostra quanto esperar e usa o Retry-After', async () => {
    vi.mocked(authApiRepository.resendVerificationCode).mockRejectedValue(
      new ApiError({ status: 429, code: 'TOO_MANY_REQUESTS', message: 'Muitas tentativas.', retryAfterSeconds: 30 }),
    );
    renderPage();
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Reenviar código' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Muitas tentativas.');
    expect(screen.getByRole('button', { name: 'Reenviar código em 0:30' })).toBeDisabled();
  });

  it('conta ja confirmada mostra o sucesso, sem formulario', () => {
    renderPage({ user: customerUser });

    expect(screen.getByText('E-mail confirmado.')).toBeInTheDocument();
    expect(screen.queryByLabelText('Código')).not.toBeInTheDocument();
  });

  it('"Agora nao" volta ao Inicio', async () => {
    renderPage();
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Agora não' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Início' })).toBeInTheDocument();
  });
});

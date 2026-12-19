import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';

import { ApiError } from '@/data/datasource/api-error';
import { authApiRepository } from '@/modules/auth/data/repository/auth-api-repository';
import { VerifyEmailPage } from '@/modules/auth/presentation/pages/VerifyEmailPage/VerifyEmailPage';
import { createTestClient } from '@/test/support/query-client';
import { renderWithProviders } from '@/test/support/render-with-providers';
import { customerUser, seedMe, unverifiedUser } from '@/test/support/session';

vi.mock('@/modules/auth/data/repository/auth-api-repository');

type RenderOptions = { codeJustSent?: boolean; user?: typeof unverifiedUser; returnTo?: unknown };

function renderPage({ codeJustSent = false, user = unverifiedUser, returnTo }: RenderOptions = {}) {
  const client = createTestClient();
  seedMe(client, user);
  const state = codeJustSent || returnTo !== undefined ? { codeJustSent, returnTo } : null;
  renderWithProviders(
    <Routes>
      <Route path="/confirmar-email" element={<VerifyEmailPage />} />
      <Route path="/" element={<h1>Início</h1>} />
      <Route path="/pets" element={<h1>Meus pets</h1>} />
    </Routes>,
    { client, route: { pathname: '/confirmar-email', state } },
  );
  return client;
}

const box = (position: number) => screen.getByRole('textbox', { name: `Dígito ${position} de 6` });
const codeGroup = () => screen.getByRole('group', { name: 'Código de verificação' });

describe('VerifyEmailPage', () => {
  it('mostra o e-mail do /me, as 6 caixas do codigo e a dica de tentativas', () => {
    renderPage();

    expect(screen.getByRole('heading', { level: 1, name: 'Confirmar e-mail' })).toBeInTheDocument();
    expect(screen.getByText('cliente@petapp.local')).toBeInTheDocument();
    expect(screen.getAllByRole('textbox')).toHaveLength(6);
    expect(box(1)).toHaveFocus();
    expect(codeGroup()).toHaveAccessibleDescription('Depois de 5 tentativas erradas, peça um novo código.');
  });

  it('logo apos o cadastro o reenvio comeca em espera; aberto pelo Inicio ja vem liberado', () => {
    renderPage({ codeJustSent: true });
    expect(screen.getByRole('button', { name: 'Reenviar código em 1:00' })).toBeDisabled();
  });

  it('valida o codigo sem rede', async () => {
    renderPage();
    const user = userEvent.setup();

    await user.keyboard('123');
    await user.click(screen.getByRole('button', { name: 'Confirmar' }));

    expect(await screen.findByText('O código deve ter 6 dígitos.')).toBeInTheDocument();
    expect(authApiRepository.confirmEmail).not.toHaveBeenCalled();
    // Foco na primeira caixa vazia
    expect(box(4)).toHaveFocus();
    expect(box(4)).toHaveAccessibleDescription('O código deve ter 6 dígitos.');
  });

  it('caixa vazia no meio nao envia', async () => {
    renderPage();
    const user = userEvent.setup();

    await user.keyboard('12');
    await user.click(box(4));
    await user.keyboard('456');
    await user.click(screen.getByRole('button', { name: 'Confirmar' }));

    expect(await screen.findByText('O código deve ter 6 dígitos.')).toBeInTheDocument();
    expect(authApiRepository.confirmEmail).not.toHaveBeenCalled();
    expect(box(3)).toHaveFocus();
  });

  it('completar a 6a caixa envia sozinho, refaz o /me e mostra o sucesso', async () => {
    vi.mocked(authApiRepository.confirmEmail).mockResolvedValue();
    const client = renderPage();
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    const user = userEvent.setup();

    await user.keyboard('012345');

    expect(await screen.findByText('E-mail confirmado.')).toBeInTheDocument();
    expect(authApiRepository.confirmEmail).toHaveBeenCalledWith({ email: 'cliente@petapp.local', code: '012345' });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['me'] });

    await user.click(screen.getByRole('button', { name: 'Continuar' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Início' })).toBeInTheDocument();
  });

  it('colar o codigo com espacos e tracos envia o codigo normalizado', async () => {
    vi.mocked(authApiRepository.confirmEmail).mockResolvedValue();
    renderPage();
    const user = userEvent.setup();

    await user.paste(' 012-345 ');

    expect(await screen.findByText('E-mail confirmado.')).toBeInTheDocument();
    expect(authApiRepository.confirmEmail).toHaveBeenCalledWith({ email: 'cliente@petapp.local', code: '012345' });
  });

  it('autopreenchimento do codigo na 1a caixa envia', async () => {
    vi.mocked(authApiRepository.confirmEmail).mockResolvedValue();
    renderPage();

    fireEvent.change(box(1), { target: { value: '654321' } });

    expect(await screen.findByText('E-mail confirmado.')).toBeInTheDocument();
    expect(authApiRepository.confirmEmail).toHaveBeenCalledWith({ email: 'cliente@petapp.local', code: '654321' });
  });

  it('envio automatico em andamento: Confirmar e Enter nao enviam de novo', async () => {
    let resolveConfirm: () => void = () => {};
    vi.mocked(authApiRepository.confirmEmail).mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveConfirm = resolve;
        }),
    );
    renderPage();
    const user = userEvent.setup();

    await user.keyboard('123456');
    await user.keyboard('{Enter}');
    fireEvent.submit(box(6).closest('form') as HTMLFormElement);
    expect(authApiRepository.confirmEmail).toHaveBeenCalledTimes(1);

    resolveConfirm();
    expect(await screen.findByText('E-mail confirmado.')).toBeInTheDocument();
    expect(authApiRepository.confirmEmail).toHaveBeenCalledTimes(1);
  });

  it('erro geral mantem o codigo nas caixas e Confirmar envia de novo', async () => {
    vi.mocked(authApiRepository.confirmEmail)
      .mockRejectedValueOnce(new ApiError({ status: 500, code: 'INTERNAL_ERROR', message: 'Erro inesperado.' }))
      .mockResolvedValueOnce();
    renderPage();
    const user = userEvent.setup();

    await user.keyboard('123456');
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(box(6)).toHaveValue('6');

    await user.click(screen.getByRole('button', { name: 'Confirmar' }));

    expect(await screen.findByText('E-mail confirmado.')).toBeInTheDocument();
    expect(authApiRepository.confirmEmail).toHaveBeenCalledTimes(2);
  });

  it('codigo errado limpa as caixas, marca o erro e volta o foco para a primeira', async () => {
    vi.mocked(authApiRepository.confirmEmail).mockRejectedValue(
      new ApiError({ status: 422, code: 'INVALID_VERIFICATION_CODE', message: 'Código inválido ou expirado.' }),
    );
    renderPage();
    const user = userEvent.setup();

    await user.keyboard('123456');

    expect(await screen.findByText('Código inválido ou expirado.')).toBeInTheDocument();
    for (const position of [1, 2, 3, 4, 5, 6]) {
      expect(box(position)).toHaveValue('');
      expect(box(position)).toHaveAttribute('aria-invalid', 'true');
    }
    expect(box(1)).toHaveFocus();
    expect(box(1)).toHaveAccessibleDescription('Código inválido ou expirado.');

    // Digitar o código novo tira o erro (sem "deve ter 6 dígitos" a cada dígito)
    await user.keyboard('9');
    expect(screen.queryByText('Código inválido ou expirado.')).not.toBeInTheDocument();
    expect(screen.queryByText('O código deve ter 6 dígitos.')).not.toBeInTheDocument();
    expect(box(1)).not.toHaveAttribute('aria-invalid');

    // Segunda tentativa também é enviada sozinha
    await user.keyboard('87654');
    await waitFor(() => expect(authApiRepository.confirmEmail).toHaveBeenCalledTimes(2));
    expect(authApiRepository.confirmEmail).toHaveBeenLastCalledWith({ email: 'cliente@petapp.local', code: '987654' });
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
    expect(screen.queryByRole('group', { name: 'Código de verificação' })).not.toBeInTheDocument();
  });

  it('"Agora nao" volta ao Inicio', async () => {
    renderPage();
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Agora não' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Início' })).toBeInTheDocument();
  });

  // WC-016: a página de origem do cadastro (estado returnTo, validado) é o destino de "Agora não" e "Continuar"
  it('"Agora nao" volta a pagina de origem do cadastro', async () => {
    renderPage({ codeJustSent: true, returnTo: '/pets' });

    await userEvent.click(screen.getByRole('button', { name: 'Agora não' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Meus pets' })).toBeInTheDocument();
  });

  it('"Continuar" depois de confirmar volta a pagina de origem do cadastro', async () => {
    renderPage({ user: customerUser, returnTo: '/pets' });

    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Meus pets' })).toBeInTheDocument();
  });

  it.each(['//evil.com/pets', 'https://evil.com/pets', '/entrar', 42])(
    'origem invalida (%s) e ignorada: vai ao Inicio',
    async (returnTo) => {
      renderPage({ returnTo });

      await userEvent.click(screen.getByRole('button', { name: 'Agora não' }));

      expect(screen.getByRole('heading', { level: 1, name: 'Início' })).toBeInTheDocument();
    },
  );
});

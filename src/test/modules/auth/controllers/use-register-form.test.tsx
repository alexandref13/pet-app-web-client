import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router';

import { ApiError } from '@/data/datasource/api-error';
import { sessionRepository } from '@/data/repository/session-repository';
import { EXISTING_ACCOUNT_NOTICE, REGISTERED_NOTICE } from '@/modules/auth/controllers/use-register-form';
import { authApiRepository } from '@/modules/auth/data/repository/auth-api-repository';
import { RegisterPage } from '@/modules/auth/presentation/pages/RegisterPage/RegisterPage';
import { useEmailVerificationPromptStore } from '@/store/use-email-verification-prompt-store';
import { renderWithProviders } from '@/test/support/render-with-providers';

vi.mock('@/data/repository/session-repository');
vi.mock('@/modules/auth/data/repository/auth-api-repository');

const tokens = { accessToken: 'a', refreshToken: 'r', expiresInSeconds: 1, refreshExpiresInSeconds: 2 };

function LoginProbe() {
  const state = useLocation().state as { email?: string; notice?: string; from?: string } | null;
  return (
    <>
      <p>login: {state?.email} | {state?.notice}</p>
      <p data-testid="from">{state?.from ?? 'sem origem'}</p>
    </>
  );
}

function renderRegister(state: unknown = null) {
  return renderWithProviders(
    <Routes>
      <Route path="/criar-conta" element={<RegisterPage />} />
      <Route path="/entrar" element={<LoginProbe />} />
    </Routes>,
    { route: { pathname: '/criar-conta', state } },
  );
}

async function fillValid() {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Nome'), ' Ana Souza ');
  await user.type(screen.getByLabelText('E-mail'), 'ana@petapp.local');
  await user.type(screen.getByLabelText('Celular'), '11987654321');
  await user.type(screen.getByLabelText('Senha', { exact: true }), 'senha-123');
  await user.type(screen.getByLabelText('Confirmar senha'), 'senha-123');
  return user;
}

describe('useRegisterForm (via RegisterPage)', () => {
  beforeEach(() => {
    useEmailVerificationPromptStore.getState().clear();
  });

  it('deve validar no cliente, sem rede, e focar o primeiro campo invalido', async () => {
    renderRegister();
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(await screen.findByText('Informe o nome.')).toBeInTheDocument();
    expect(screen.getByText('Informe o telefone.')).toBeInTheDocument();
    expect(screen.getByLabelText('Nome')).toHaveFocus();
    expect(authApiRepository.register).not.toHaveBeenCalled();
  });

  it('deve cadastrar, pedir a confirmacao de e-mail e entrar com os mesmos dados', async () => {
    vi.mocked(authApiRepository.register).mockResolvedValue();
    vi.mocked(authApiRepository.login).mockImplementation(async () => {
      // O pedido de confirmação já existe quando a sessão começa
      expect(useEmailVerificationPromptStore.getState().isPending).toBe(true);
      return tokens;
    });
    renderRegister();
    const user = await fillValid();

    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    await waitFor(() => expect(sessionRepository.startSession).toHaveBeenCalledWith(tokens));
    expect(authApiRepository.register).toHaveBeenCalledWith({
      name: 'Ana Souza',
      email: 'ana@petapp.local',
      phone: '11987654321',
      password: 'senha-123',
      birthDate: null,
      address: null,
    });
    expect(authApiRepository.login).toHaveBeenCalledWith({ email: 'ana@petapp.local', password: 'senha-123' });
  });

  it.each([
    ['INVALID_CREDENTIALS', 401, EXISTING_ACCOUNT_NOTICE],
    ['INTERNAL_ERROR', 500, REGISTERED_NOTICE],
  ])('login automatico com %s vai para entrar com o e-mail e o aviso', async (code, status, notice) => {
    vi.mocked(authApiRepository.register).mockResolvedValue();
    vi.mocked(authApiRepository.login).mockRejectedValue(new ApiError({ status, code, message: 'x' }));
    renderRegister();
    const user = await fillValid();

    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(await screen.findByText(`login: ana@petapp.local | ${notice}`)).toBeInTheDocument();
    expect(useEmailVerificationPromptStore.getState().isPending).toBe(false);
  });

  // WC-016: a página de origem do visitante sobrevive à volta para Entrar
  it.each([
    [{ from: '/pets?aba=2' }, '/pets?aba=2'],
    [{ from: '//evil.com' }, 'sem origem'],
    [null, 'sem origem'],
  ])('login automatico que falha leva a origem valida para entrar (%j)', async (state, expected) => {
    vi.mocked(authApiRepository.register).mockResolvedValue();
    vi.mocked(authApiRepository.login).mockRejectedValue(new ApiError({ status: 401, code: 'INVALID_CREDENTIALS', message: 'x' }));
    renderRegister(state);
    const user = await fillValid();

    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(await screen.findByText(`login: ana@petapp.local | ${EXISTING_ACCOUNT_NOTICE}`)).toBeInTheDocument();
    expect(screen.getByTestId('from')).toHaveTextContent(expected);
  });

  it('deve mostrar o 422 do backend no campo e focar nele', async () => {
    vi.mocked(authApiRepository.register).mockRejectedValue(
      new ApiError({
        status: 422,
        code: 'VALIDATION_ERROR',
        message: 'Dados inválidos.',
        details: [{ field: 'phone', message: 'Telefone inválido.' }],
      }),
    );
    renderRegister();
    const user = await fillValid();

    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(await screen.findByText('Telefone inválido.')).toBeInTheDocument();
    expect(screen.getByLabelText('Celular')).toHaveFocus();
    expect(authApiRepository.login).not.toHaveBeenCalled();
  });

  it('deve mostrar erro geral (rede) como alerta', async () => {
    vi.mocked(authApiRepository.register).mockRejectedValue(
      new ApiError({ status: null, code: 'NETWORK_ERROR', message: 'Sem conexão.' }),
    );
    renderRegister();
    const user = await fillValid();

    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Sem conexão.');
  });
});

import { renderHook, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import userEvent from '@testing-library/user-event';

import { ApiError } from '@/data/datasource/api-error';
import { sessionRepository } from '@/data/repository/session-repository';
import { useLoginForm } from '@/modules/auth/controllers/use-login-form';
import { authApiRepository } from '@/modules/auth/data/repository/auth-api-repository';
import { LoginForm } from '@/modules/auth/presentation/components/LoginForm/LoginForm';
import { SESSION_EXPIRED_NOTICE } from '@/shared/helpers/session-end-messages';
import { initialSessionState, useSessionStore } from '@/store/use-session-store';
import { createTestClient, makeWrapper } from '@/test/support/query-client';
import { renderWithProviders } from '@/test/support/render-with-providers';

vi.mock('@/data/repository/session-repository');
vi.mock('@/modules/auth/data/repository/auth-api-repository');

const tokens = { accessToken: 'a', refreshToken: 'r', expiresInSeconds: 1, refreshExpiresInSeconds: 2 };

function Harness() {
  const { notice, formError, submit, ...form } = useLoginForm();
  return (
    <>
      {notice ? <p role="alert">{notice}</p> : null}
      {formError ? <p role="alert">{formError}</p> : null}
      <LoginForm {...form} onSubmit={submit} forgotPasswordTo="/esqueci-senha" />
    </>
  );
}

async function fill(email: string, password: string) {
  const user = userEvent.setup();
  if (email) await user.type(screen.getByLabelText('E-mail'), email);
  if (password) await user.type(screen.getByLabelText('Senha'), password);
  return user;
}

describe('useLoginForm', () => {
  beforeEach(() => {
    useSessionStore.setState({ ...initialSessionState, status: 'unauthenticated' });
    vi.mocked(authApiRepository.login).mockResolvedValue(tokens);
    vi.mocked(sessionRepository.startSession).mockResolvedValue();
  });

  it('deve mostrar as mensagens de validacao e nao chamar a rede', async () => {
    renderWithProviders(<Harness />);
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(screen.getByText('Informe o e-mail.')).toBeInTheDocument();
    expect(screen.getByText('Informe a senha.')).toBeInTheDocument();
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('E-mail')).toHaveFocus();
    expect(authApiRepository.login).not.toHaveBeenCalled();
  });

  it('deve recusar e-mail invalido', async () => {
    renderWithProviders(<Harness />);
    const user = await fill('abc', 'x');

    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(screen.getByText('Informe um e-mail válido.')).toBeInTheDocument();
    expect(authApiRepository.login).not.toHaveBeenCalled();
  });

  it('deve enviar os valores exatos digitados (input type=email ja apara o e-mail no navegador)', async () => {
    renderWithProviders(<Harness />);
    const user = await fill('  lojista@petapp.local ', '  senha 1  ');

    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => expect(sessionRepository.startSession).toHaveBeenCalledWith(tokens));
    expect(authApiRepository.login).toHaveBeenCalledExactlyOnceWith({
      email: 'lojista@petapp.local',
      password: '  senha 1  ',
    });
  });

  it('deve enviar uma unica vez em duplo envio no mesmo tick', async () => {
    renderWithProviders(<Harness />);
    const user = await fill('a@b.co', 'x');
    const form = screen.getByRole('button', { name: 'Entrar' }).closest('form');
    if (!form) throw new Error('form');

    form.requestSubmit();
    form.requestSubmit();
    await waitFor(() => expect(authApiRepository.login).toHaveBeenCalled());
    await user.tab();

    expect(authApiRepository.login).toHaveBeenCalledTimes(1);
  });

  it('deve mostrar o erro geral em INVALID_CREDENTIALS e manter os valores', async () => {
    vi.mocked(authApiRepository.login).mockRejectedValue(
      new ApiError({ status: 401, code: 'INVALID_CREDENTIALS', message: 'E-mail ou senha inválidos.' }),
    );
    renderWithProviders(<Harness />);
    const user = await fill('a@b.co', 'errada');

    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha inválidos.');
    expect(screen.getByLabelText('E-mail')).toHaveValue('a@b.co');
    expect(screen.getByLabelText('Senha')).toHaveValue('errada');
    expect(sessionRepository.startSession).not.toHaveBeenCalled();
  });

  it('deve aplicar os erros 422 nos campos e focar o e-mail', async () => {
    vi.mocked(authApiRepository.login).mockRejectedValue(
      new ApiError({
        status: 422,
        code: 'VALIDATION_ERROR',
        message: 'Dados inválidos.',
        details: [
          { field: 'email', message: 'Informe o e-mail.' },
          { field: 'password', message: 'Informe a senha.' },
        ],
      }),
    );
    renderWithProviders(<Harness />);
    const user = await fill('a@b.co', 'x');

    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByText('Informe a senha.')).toBeInTheDocument();
    expect(screen.getByText('Informe o e-mail.')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText('E-mail')).toHaveFocus());
  });

  it('deve mostrar a mensagem do backend quando o 422 nao casa com campo', async () => {
    vi.mocked(authApiRepository.login).mockRejectedValue(
      new ApiError({
        status: 422,
        code: 'VALIDATION_ERROR',
        message: 'Dados inválidos.',
        details: [{ field: 'outro', message: 'x' }],
      }),
    );
    renderWithProviders(<Harness />);
    const user = await fill('a@b.co', 'x');

    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Dados inválidos.');
  });

  it.each([
    [429, 'TOO_MANY_REQUESTS', 600, 'Muitas tentativas. Tente novamente em 10 min.'],
    [429, 'TOO_MANY_REQUESTS', 30, 'Muitas tentativas. Tente novamente em 30 s.'],
    [429, 'TOO_MANY_REQUESTS', undefined, 'Muitas tentativas.'],
    [503, 'SERVICE_UNAVAILABLE', 1, 'Indisponível. Tente novamente em 1 s.'],
  ])('deve mostrar a espera do Retry-After (%i, %is)', async (status, code, retryAfterSeconds, expected) => {
    const message = expected.split(' Tente')[0];
    vi.mocked(authApiRepository.login).mockRejectedValue(new ApiError({ status, code, message, retryAfterSeconds }));
    renderWithProviders(<Harness />);
    const user = await fill('a@b.co', 'x');

    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(expected);
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeEnabled();
  });

  it('deve mostrar a mensagem de rede', async () => {
    vi.mocked(authApiRepository.login).mockRejectedValue(
      new ApiError({ status: null, code: 'NETWORK_ERROR', message: 'Sem conexão. Verifique sua internet e tente novamente.' }),
    );
    renderWithProviders(<Harness />);
    const user = await fill('a@b.co', 'x');

    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Sem conexão. Verifique sua internet e tente novamente.');
  });

  it.each([
    ['expired' as const, SESSION_EXPIRED_NOTICE],
  ])('deve mostrar o aviso de fim de sessao (%s) e esconde-lo ao enviar', async (reason, message) => {
    useSessionStore.getState().clearSession(reason);
    renderWithProviders(<Harness />);
    expect(screen.getByRole('alert')).toHaveTextContent(message);
    const user = await fill('a@b.co', 'x');

    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => expect(sessionRepository.startSession).toHaveBeenCalled());
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(useSessionStore.getState().endReason).toBeNull();
  });

  // WC-016: a origem (validada) vai para o link "Criar conta"; e-mail e aviso continuam lidos do mesmo estado
  it.each([
    [{ from: '/agenda', email: 'ana@petapp.local' }, { from: '/agenda' }],
    [{ from: '/conta?aba=enderecos' }, { from: '/conta?aba=enderecos' }],
    [{ from: '/confirmar-email' }, {}],
    [{ from: 'https://evil.com/pets' }, {}],
    [null, {}],
  ])('returnState de %j → %j', (state, expected) => {
    const QueryWrapper = makeWrapper(createTestClient());
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryWrapper>
        <MemoryRouter initialEntries={[{ pathname: '/entrar', state }]}>{children}</MemoryRouter>
      </QueryWrapper>
    );

    const { result } = renderHook(() => useLoginForm(), { wrapper });

    expect(result.current.returnState).toEqual(expected);
  });
});

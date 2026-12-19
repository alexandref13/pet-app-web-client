import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router';

import { createQueryClient } from '@/app/query-client';
import { setupSessionBridge } from '@/app/setup-session-bridge';
import { setupSessionSync } from '@/app/setup-session-sync';
import { authHttpClient } from '@/data/datasource/auth-http-client';
import { httpClient } from '@/data/datasource/http-client';
import { REFRESH_TOKEN_KEY, tokenStorage } from '@/data/datasource/token-storage';
import { RootRouter } from '@/navigation/RootRouter';
import { useSessionStore } from '@/store/use-session-store';
import { renderWithProviders } from '@/test/support/render-with-providers';
import { expectNoSecretsInMutationCache } from '@/test/support/mutation-cache';
import { customerMeDto, resetSession, tokenResponseDto } from '@/test/support/session';

// Fluxo real: sessao, http-client e interceptors; so o adapter HTTP (a rede) e falso
type Handler = (config: InternalAxiosRequestConfig) => { status: number; data?: unknown };

function installAdapter(handler: Handler): InternalAxiosRequestConfig[] {
  const requests: InternalAxiosRequestConfig[] = [];
  const adapter = async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
    requests.push(config);
    const { status, data } = handler(config);
    const response = { status, statusText: '', headers: {}, config, data } as AxiosResponse;
    if (status >= 400) throw new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, {}, response);
    return response;
  };
  httpClient.defaults.adapter = adapter;
  authHttpClient.defaults.adapter = adapter;
  return requests;
}

function route(meDto: unknown): Handler {
  return (config) => {
    if (config.url === '/auth/login') return { status: 200, data: tokenResponseDto };
    if (config.url === '/me') return { status: 200, data: meDto };
    if (config.url === '/users') return { status: 202, data: { message: 'ok' } };
    if (config.url === '/auth/logout') return { status: 204 };
    if (config.url === '/auth/password-reset/request') return { status: 202, data: { message: RESET_SENT_MESSAGE } };
    if (config.url === '/auth/password-reset/verify') return { status: 200, data: { reset_token: RESET_TOKEN, expires_in: 600 } };
    if (config.url === '/auth/password-reset/confirm') return { status: 204 };
    return { status: 404, data: { error: { code: 'NOT_FOUND', message: 'x', details: [] } } };
  };
}

const RESET_SENT_MESSAGE = 'Se o e-mail estiver cadastrado, enviaremos um código para redefinir a senha.';
const RESET_TOKEN = 'Zb3kQ9vX1m0pL7sT2wYc8RfHn4uJ6aEdGqKiOoBtVy5';
const RESET_CODE = '012345';
const NEW_PASSWORD = 'nova-senha-123';

async function login() {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('E-mail'), 'cliente@petapp.local');
  await user.type(screen.getByLabelText('Senha'), 'senha-123');
  await user.click(screen.getByRole('button', { name: 'Entrar' }));
}

describe('RootRouter (integracao da sessao do cliente)', () => {
  beforeAll(() => {
    setupSessionBridge();
    setupSessionSync();
  });

  beforeEach(async () => {
    await resetSession();
    useSessionStore.getState().clearSession();
  });

  afterEach(() => {
    httpClient.defaults.adapter = undefined;
    authHttpClient.defaults.adapter = undefined;
  });

  it('deve entrar no Inicio com a saudacao quando o cliente faz login', async () => {
    installAdapter(route(customerMeDto));
    renderWithProviders(<RootRouter />, { client: createQueryClient(), route: '/entrar' });

    await login();

    expect(await screen.findByRole('heading', { level: 1, name: 'Início' })).toBeInTheDocument();
    expect(await screen.findByText('Olá, Ana!')).toBeInTheDocument();
    expect(await tokenStorage.getRefreshToken()).toBe('refresh-1');
  });

  it('deve criar a conta, entrar sozinho e abrir Confirmar e-mail com o reenvio em espera', async () => {
    const requests = installAdapter(route({ ...customerMeDto, email_verified: false }));
    renderWithProviders(<RootRouter />, { client: createQueryClient(), route: '/criar-conta' });
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Nome'), 'Ana Souza');
    await user.type(screen.getByLabelText('E-mail'), 'cliente@petapp.local');
    await user.type(screen.getByLabelText('Celular'), '11987654321');
    await user.type(screen.getAllByLabelText('Senha')[0], 'senha-123');
    await user.type(screen.getByLabelText('Confirmar senha'), 'senha-123');
    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Confirmar e-mail' })).toBeInTheDocument();
    expect(await screen.findByText('cliente@petapp.local')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reenviar código em 1:00/ })).toBeDisabled();
    const signUp = requests.find((request) => request.url === '/users');
    expect(JSON.parse(String(signUp?.data))).toEqual({
      name: 'Ana Souza',
      email: 'cliente@petapp.local',
      phone: '11987654321',
      password: 'senha-123',
      birth_date: null,
      address: null,
    });
  });

  it('deve voltar ao login sem requisicoes quando outra aba remove o refresh token', async () => {
    const requests = installAdapter(route(customerMeDto));
    renderWithProviders(<RootRouter />, { client: createQueryClient() });
    await login();
    await screen.findByText('Olá, Ana!');
    const before = requests.length;

    act(() => {
      localStorage.removeItem(REFRESH_TOKEN_KEY);
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: REFRESH_TOKEN_KEY,
          oldValue: 'refresh-1',
          newValue: null,
          storageArea: localStorage,
        }),
      );
    });

    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'Entrar' })).toBeInTheDocument());
    expect(requests).toHaveLength(before);
  });

  it('deve redefinir a senha (e-mail, codigo, nova senha) e voltar a Entrar sem deixar segredos', async () => {
    const requests = installAdapter(route(customerMeDto));
    window.history.replaceState(null, '', '/entrar');
    const client = createQueryClient();
    // BrowserRouter de verdade: o teste confere a URL e o window.history.state
    render(
      <QueryClientProvider client={client}>
        <BrowserRouter>
          <RootRouter />
        </BrowserRouter>
      </QueryClientProvider>,
    );
    const user = userEvent.setup();

    await user.click(await screen.findByRole('link', { name: 'Esqueci minha senha' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Recuperar senha' })).toBeInTheDocument();
    expect(screen.getByLabelText('E-mail')).toHaveFocus();
    await user.type(screen.getByLabelText('E-mail'), ' cliente@petapp.local ');
    await user.click(screen.getByRole('button', { name: 'Enviar código' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Digite o código' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(RESET_SENT_MESSAGE);
    await user.keyboard(RESET_CODE);

    expect(await screen.findByRole('heading', { level: 1, name: 'Nova senha' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/esqueci-senha/nova-senha');
    expect(screen.getByLabelText('Nova senha', { selector: 'input' })).toHaveFocus();
    await user.type(screen.getByLabelText('Nova senha', { selector: 'input' }), NEW_PASSWORD);
    await user.type(screen.getByLabelText('Confirmar nova senha'), NEW_PASSWORD);
    await user.click(screen.getByRole('button', { name: 'Salvar nova senha' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Entrar' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Senha alterada. Entre com a nova senha.');
    expect(screen.getByLabelText('E-mail')).toHaveValue('cliente@petapp.local');
    expect(screen.getByLabelText('Senha')).toHaveFocus();

    const bodies = requests.map((request) => [request.url, JSON.parse(String(request.data ?? 'null'))]);
    expect(bodies).toEqual([
      ['/auth/password-reset/request', { email: 'cliente@petapp.local' }],
      ['/auth/password-reset/verify', { email: 'cliente@petapp.local', code: RESET_CODE }],
      [
        '/auth/password-reset/confirm',
        { reset_token: RESET_TOKEN, new_password: NEW_PASSWORD, new_password_confirmation: NEW_PASSWORD },
      ],
    ]);

    // Nenhum segredo na URL, no histórico, no storage nem no cache de mutations
    const traces = [
      window.location.href,
      JSON.stringify(window.history.state),
      JSON.stringify({ ...localStorage }),
      JSON.stringify({ ...sessionStorage }),
    ].join(' ');
    for (const secret of [RESET_TOKEN, RESET_CODE, NEW_PASSWORD]) expect(traces).not.toContain(secret);
    await expectNoSecretsInMutationCache(client);

    // Voltar no histórico não reabre a etapa do código já gasto
    act(() => window.history.back());
    await waitFor(() => expect(window.location.pathname).toBe('/esqueci-senha'));
  });
});

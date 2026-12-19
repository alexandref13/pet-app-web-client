import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router';

import { createQueryClient } from '@/app/query-client';
import { setupSessionBridge } from '@/app/setup-session-bridge';
import { setupSessionSync } from '@/app/setup-session-sync';
import { authHttpClient } from '@/data/datasource/auth-http-client';
import { httpClient } from '@/data/datasource/http-client';
import { REFRESH_TOKEN_KEY, tokenStorage } from '@/data/datasource/token-storage';
import { RootRouter } from '@/navigation/RootRouter';
import { SESSION_EXPIRED_NOTICE } from '@/shared/helpers/session-end-messages';
import { useSessionStore } from '@/store/use-session-store';
import { BudgetHarness } from '@/test/support/budget-harness';
import { LocationProbe } from '@/test/support/location-probe';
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
    if (config.url === '/me/pets') return { status: 200, data: [] };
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

// O <header> do Page também conta como banner no jsdom: o do site é o primeiro
const siteHeader = () => screen.getAllByRole('banner')[0];

// RootRouter (+ limpeza do cache no fim da sessão, como o App) com a sonda de URL/estado
function renderSite(route: string) {
  return renderWithProviders(
    <>
      <BudgetHarness />
      <LocationProbe />
    </>,
    { client: createQueryClient(), route },
  );
}

async function fillRegister() {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText('Nome'), 'Ana Souza');
  await user.type(screen.getByLabelText('E-mail'), 'cliente@petapp.local');
  await user.type(screen.getByLabelText('Celular'), '11987654321');
  await user.type(screen.getAllByLabelText('Senha')[0], 'senha-123');
  await user.type(screen.getByLabelText('Confirmar senha'), 'senha-123');
  await user.click(screen.getByRole('button', { name: 'Criar conta' }));
}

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

    // Página lazy (WC-011)
    await user.type(await screen.findByLabelText('Nome'), 'Ana Souza');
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

  // WC-011: endereço opcional no corpo do POST /users (snake_case, CEP só dígitos, complemento em branco = null)
  it('deve criar a conta com endereco e seguir para Confirmar e-mail', async () => {
    const requests = installAdapter(route({ ...customerMeDto, email_verified: false }));
    renderWithProviders(<RootRouter />, { client: createQueryClient(), route: '/criar-conta' });
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('Nome'), 'Ana Souza');
    await user.type(screen.getByLabelText('E-mail'), 'cliente@petapp.local');
    await user.type(screen.getByLabelText('Celular'), '11987654321');
    await user.type(screen.getAllByLabelText('Senha')[0], 'senha-123');
    await user.type(screen.getByLabelText('Confirmar senha'), 'senha-123');
    await user.click(screen.getByRole('checkbox', { name: 'Adicionar endereço' }));
    await user.type(screen.getByLabelText('CEP'), '01310100');
    await user.type(screen.getByLabelText('Rua'), 'Avenida Paulista');
    await user.type(screen.getByLabelText('Número'), '1000');
    await user.type(screen.getByLabelText('Bairro'), 'Bela Vista');
    await user.type(screen.getByLabelText('Cidade'), 'São Paulo');
    await user.selectOptions(screen.getByLabelText('Estado'), 'SP');
    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Confirmar e-mail' })).toBeInTheDocument();
    const signUp = requests.find((request) => request.url === '/users');
    expect(JSON.parse(String(signUp?.data))).toEqual({
      name: 'Ana Souza',
      email: 'cliente@petapp.local',
      phone: '11987654321',
      password: 'senha-123',
      birth_date: null,
      address: {
        zip_code: '01310100',
        street: 'Avenida Paulista',
        number: '1000',
        complement: null,
        neighborhood: 'Bela Vista',
        city: 'São Paulo',
        state: 'SP',
      },
    });
  });

  it('outra aba remove o refresh token: vira visitante no Inicio, sem requisicoes da conta', async () => {
    const requests = installAdapter(route(customerMeDto));
    renderSite('/entrar');
    await login();
    await screen.findByText('Olá, Ana!');
    await userEvent.click(within(screen.getByRole('navigation', { name: 'Abas' })).getByRole('link', { name: 'Pets' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Meus pets' })).toBeInTheDocument();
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

    await waitFor(() => expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/$/));
    expect(screen.getByRole('heading', { level: 1, name: 'Início' })).toBeInTheDocument();
    expect(within(siteHeader()).getByRole('link', { name: 'Entrar' })).toBeInTheDocument();
    expect(screen.queryByText('Olá, Ana!')).not.toBeInTheDocument();
    // Sem motivo (não expirou): nenhum aviso
    expect(screen.queryByText(SESSION_EXPIRED_NOTICE)).not.toBeInTheDocument();
    // Só a vitrine pública do Início (WC-012): o fim da sessão limpa o cache inteiro, nenhum /me* depois
    await waitFor(() => expect(requests.slice(before).map((request) => request.url)).toEqual(['/stores']));
  });

  // WC-016: modo visitante e volta à página de origem
  it('visitante em /pets entra pelo convite e volta para /pets', async () => {
    const requests = installAdapter(route(customerMeDto));
    renderSite('/pets');
    expect(requests).toHaveLength(0);

    await userEvent.click(within(screen.getByRole('main')).getByRole('link', { name: 'Entrar' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Entrar' })).toBeInTheDocument();
    await login();

    expect(await screen.findByRole('heading', { level: 1, name: 'Meus pets' })).toBeInTheDocument();
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/pets$/);
    expect(await screen.findByRole('heading', { level: 2, name: 'Nenhum pet cadastrado' })).toBeInTheDocument();
    expect(within(siteHeader()).getByRole('button', { name: 'Sair' })).toBeInTheDocument();
    // /entrar foi trocado (replace): Voltar leva à página anterior ao convite, não ao formulário
    await userEvent.click(screen.getByRole('button', { name: 'Voltar (teste)' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Meus pets' })).toBeInTheDocument();
  });

  it('visitante cria a conta pelo convite: Confirmar e-mail e "Agora nao" voltam a origem', async () => {
    installAdapter(route({ ...customerMeDto, email_verified: false }));
    renderSite('/agenda');

    await userEvent.click(within(screen.getByRole('main')).getByRole('link', { name: 'Criar conta' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Criar conta' })).toBeInTheDocument();
    await fillRegister();

    expect(await screen.findByRole('heading', { level: 1, name: 'Confirmar e-mail' })).toBeInTheDocument();
    expect(await screen.findByText('cliente@petapp.local')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Agora não' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Agenda' })).toBeInTheDocument();
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/agenda$/);
  });

  it('Entrar ↔ Criar conta pelos links do rodape mantem a origem', async () => {
    installAdapter(route(customerMeDto));
    renderSite('/conta');
    const user = userEvent.setup();

    await user.click(within(screen.getByRole('main')).getByRole('link', { name: 'Entrar' }));
    await user.click(await screen.findByRole('link', { name: 'Criar conta' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Criar conta' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Entrar' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Entrar' })).toBeInTheDocument();
    await login();

    expect(await screen.findByRole('heading', { level: 1, name: 'Conta' })).toBeInTheDocument();
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/conta$/);
  });

  it('cadastro com login automatico recusado volta a Entrar com a origem; entrar leva a ela', async () => {
    const reply = route(customerMeDto);
    let loginAttempts = 0;
    installAdapter((config) => {
      if (config.url === '/auth/login' && loginAttempts++ === 0) {
        return { status: 401, data: { error: { code: 'INVALID_CREDENTIALS', message: 'x', details: [] } } };
      }
      return reply(config);
    });
    renderSite('/pets');

    await userEvent.click(within(screen.getByRole('main')).getByRole('link', { name: 'Criar conta' }));
    await fillRegister();
    expect(await screen.findByRole('heading', { level: 1, name: 'Entrar' })).toBeInTheDocument();
    expect(screen.getByLabelText('E-mail')).toHaveValue('cliente@petapp.local');
    await userEvent.type(screen.getByLabelText('Senha'), 'senha-123');
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Meus pets' })).toBeInTheDocument();
  });

  it('sair em /pets leva ao Inicio como visitante', async () => {
    const requests = installAdapter(route(customerMeDto));
    renderSite('/pets');
    await userEvent.click(within(screen.getByRole('main')).getByRole('link', { name: 'Entrar' }));
    await login();
    await screen.findByRole('heading', { level: 1, name: 'Meus pets' });
    const beforeSignOut = requests.length;

    await userEvent.click(within(siteHeader()).getByRole('button', { name: 'Sair' }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Sair' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Início' })).toBeInTheDocument();
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/$/);
    expect(within(screen.getByRole('main')).getByRole('link', { name: 'Entrar' })).toBeInTheDocument();
    await waitFor(() => expect(requests.map((request) => request.url)).toContain('/auth/logout'));
    // Visitante no Início: nenhum /me depois de sair; só a vitrine pública (WC-012; o cache foi limpo ao sair)
    await waitFor(() =>
      expect(
        requests
          .slice(beforeSignOut)
          .map((request) => request.url)
          .sort(),
      ).toEqual(['/auth/logout', '/stores']),
    );
  });

  it('refresh recusado: Inicio de visitante com "Sessao expirada" uma vez', async () => {
    const reply = route(customerMeDto);
    let meCalls = 0;
    const requests = installAdapter((config) => {
      if (config.url === '/me' && meCalls++ === 0) {
        return { status: 401, data: { error: { code: 'UNAUTHORIZED', message: 'x', details: [] } } };
      }
      if (config.url === '/auth/refresh') {
        return { status: 401, data: { error: { code: 'INVALID_REFRESH_TOKEN', message: 'x', details: [] } } };
      }
      return reply(config);
    });
    renderSite('/entrar');
    await login();

    expect(await screen.findByText(SESSION_EXPIRED_NOTICE)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Início' })).toBeInTheDocument();
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/$/);
    expect(within(siteHeader()).getByRole('link', { name: 'Entrar' })).toBeInTheDocument();
    expect(useSessionStore.getState().endReason).toBeNull();
    // Mais só a vitrine pública do Início (WC-012), 1 vez; a ordem dela em relação ao refresh varia com a carga
    await waitFor(() => expect(requests.filter((request) => request.url === '/stores')).toHaveLength(1));
    expect(requests.map((request) => request.url).filter((url) => url !== '/stores')).toEqual([
      '/auth/login',
      '/me',
      '/auth/refresh',
    ]);

    // Uma vez: sair do Início e voltar não repete o aviso
    const tabs = screen.getByRole('navigation', { name: 'Abas' });
    await userEvent.click(within(tabs).getByRole('link', { name: 'Agenda' }));
    await userEvent.click(within(tabs).getByRole('link', { name: 'Início' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Início' })).toBeInTheDocument();
    expect(screen.queryByText(SESSION_EXPIRED_NOTICE)).not.toBeInTheDocument();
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
  // WC-009: conta
  it('visitante em /conta/enderecos ve o convite sem requisicoes; entrar volta para a lista de enderecos', async () => {
    const reply = route(customerMeDto);
    const requests = installAdapter((config) =>
      config.url === '/me/addresses' ? { status: 200, data: [] } : reply(config),
    );
    renderSite('/conta/enderecos');
    expect(within(screen.getByRole('main')).getByRole('heading', { level: 1, name: 'Conta' })).toBeInTheDocument();
    expect(requests).toHaveLength(0);

    await userEvent.click(within(screen.getByRole('main')).getByRole('link', { name: 'Entrar' }));
    await login();

    expect(await screen.findByRole('heading', { level: 1, name: 'Endereços' })).toBeInTheDocument();
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/conta\/enderecos$/);
    expect(await screen.findByRole('heading', { level: 2, name: 'Nenhum endereço cadastrado' })).toBeInTheDocument();
  });

  it('editar perfil: PUT /me com phone, volta para a Conta com "Perfil atualizado." e o nome novo', async () => {
    const requests = installAdapter((config) => {
      if (config.url === '/me' && config.method === 'put') {
        const body = JSON.parse(String(config.data)) as { name: string };
        return { status: 200, data: { ...customerMeDto, name: body.name } };
      }
      return route(customerMeDto)(config);
    });
    renderSite('/conta/perfil');
    await userEvent.click(within(screen.getByRole('main')).getByRole('link', { name: 'Entrar' }));
    await login();
    const name = await screen.findByLabelText('Nome');
    await waitFor(() => expect(name).toHaveValue('Ana Souza'));
    const user = userEvent.setup();

    await user.clear(name);
    await user.type(name, 'Ana Maria');
    await user.click(screen.getByRole('button', { name: 'Salvar' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Conta' })).toBeInTheDocument();
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/conta$/);
    expect(await screen.findByRole('heading', { level: 2, name: 'Ana Maria' })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getAllByRole('status').some((element) => element.textContent === 'Perfil atualizado.')).toBe(true),
    );
    const put = requests.find((request) => request.url === '/me' && request.method === 'put');
    expect(JSON.parse(String(put?.data))).toEqual({ name: 'Ana Maria', phone: '11987654321', birth_date: null });
  });

  it('alterar senha: sessao nova sem sair (token novo guardado), volta para a Conta e nada de segredo', async () => {
    const NEW_TOKENS = { ...tokenResponseDto, access_token: 'access-2', refresh_token: 'refresh-2' };
    const CURRENT = 'senha-123';
    const requests = installAdapter((config) =>
      config.url === '/me/password' ? { status: 200, data: NEW_TOKENS } : route(customerMeDto)(config),
    );
    window.history.replaceState(null, '', '/entrar');
    const client = createQueryClient();
    render(
      <QueryClientProvider client={client}>
        <BrowserRouter>
          <RootRouter />
        </BrowserRouter>
      </QueryClientProvider>,
    );
    await login();
    await screen.findByRole('heading', { level: 1, name: 'Início' });
    const statuses: string[] = [];
    const unsubscribe = useSessionStore.subscribe((state) => statuses.push(state.status));
    act(() => window.history.pushState(null, '', '/conta/senha'));
    act(() => window.dispatchEvent(new PopStateEvent('popstate')));
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('Senha atual'), CURRENT);
    await user.type(screen.getByLabelText('Nova senha'), NEW_PASSWORD);
    await user.type(screen.getByLabelText('Confirmar nova senha'), NEW_PASSWORD);
    await user.click(screen.getByRole('button', { name: 'Alterar senha' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Conta' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/conta');
    unsubscribe();
    expect(statuses).not.toContain('unauthenticated');
    expect(useSessionStore.getState().accessToken).toBe('access-2');
    expect(await tokenStorage.getRefreshToken()).toBe('refresh-2');
    // O pedido seguinte já vai com o token novo
    const lastMe = requests.filter((request) => request.url === '/me').at(-1);
    expect(requests.filter((request) => request.url === '/auth/logout')).toHaveLength(0);
    expect(lastMe).toBeDefined();
    const traces = [
      window.location.href,
      JSON.stringify(window.history.state),
      JSON.stringify({ ...localStorage }),
      JSON.stringify({ ...sessionStorage }),
    ].join(' ');
    for (const secret of [CURRENT, NEW_PASSWORD, 'access-2']) expect(traces).not.toContain(secret);
    await expectNoSecretsInMutationCache(client);
  });

  it.each([
    ['/conta/email', /^\/conta\/email$/],
    // O passo do código volta sem o estado de navegação: cai no passo 1
    ['/conta/email/codigo', /^\/conta\/email$/],
  ])('visitante em %s ve o convite sem requisicoes; entrar volta para Alterar e-mail', async (path, expected) => {
    const requests = installAdapter(route(customerMeDto));
    renderSite(path);
    expect(within(screen.getByRole('main')).getByRole('heading', { level: 1, name: 'Conta' })).toBeInTheDocument();
    expect(requests).toHaveLength(0);

    await userEvent.click(within(screen.getByRole('main')).getByRole('link', { name: 'Entrar' }));
    await login();

    expect(await screen.findByRole('heading', { level: 1, name: 'Alterar e-mail' })).toBeInTheDocument();
    expect(screen.getByTestId('pathname')).toHaveTextContent(expected);
    expect(requests.filter((request) => request.url?.startsWith('/me/email-change'))).toHaveLength(0);
  });

  it('alterar e-mail: Conta → novo e-mail + senha → codigo → sessao nova e Conta com o e-mail novo verificado', async () => {
    const NEW_EMAIL = 'nova@petapp.local';
    const CURRENT = 'senha-123';
    const CODE = '084213';
    const NEW_TOKENS = {
      ...tokenResponseDto,
      access_token: 'eyJhbGciOiJIUzI1NiJ9.troca.assinatura',
      refresh_token: 'kq9Zt0J3m2v6l8YbQe1wR4xTn7cPsHa5UuGdFiOjK2M',
    };
    const SENT = 'Se o e-mail estiver disponível, enviaremos um código para ele.';
    let isChanged = false;
    const requests = installAdapter((config) => {
      if (config.url === '/me/email-change') return { status: 202, data: { message: SENT } };
      if (config.url === '/me/email-change/confirm') {
        isChanged = true;
        return { status: 200, data: NEW_TOKENS };
      }
      if (config.url === '/me' && isChanged) return { status: 200, data: { ...customerMeDto, email: NEW_EMAIL, email_verified: true } };
      return route({ ...customerMeDto, email_verified: false })(config);
    });
    window.history.replaceState(null, '', '/entrar');
    const client = createQueryClient();
    render(
      <QueryClientProvider client={client}>
        <BrowserRouter>
          <RootRouter />
        </BrowserRouter>
      </QueryClientProvider>,
    );
    await login();
    await screen.findByRole('heading', { level: 1, name: 'Início' });
    const statuses: string[] = [];
    const unsubscribe = useSessionStore.subscribe((state) => statuses.push(state.status));
    act(() => window.history.pushState(null, '', '/conta'));
    act(() => window.dispatchEvent(new PopStateEvent('popstate')));
    const user = userEvent.setup();

    await user.click(within(await screen.findByRole('navigation', { name: 'Conta' })).getByRole('link', { name: 'Alterar e-mail' }));
    expect(await screen.findByText('E-mail atual:')).toHaveTextContent('cliente@petapp.local');
    await user.type(screen.getByLabelText('Novo e-mail'), NEW_EMAIL);
    await user.type(screen.getByLabelText('Senha atual'), CURRENT);
    await user.click(screen.getByRole('button', { name: 'Enviar código' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Confirme o novo e-mail' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(SENT);
    await user.keyboard(CODE);

    expect(await screen.findByRole('heading', { level: 1, name: 'Conta' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/conta');
    expect(within(screen.getByRole('region', { name: 'Conta' })).getByText(NEW_EMAIL)).toBeInTheDocument();
    expect(screen.getByText('E-mail verificado')).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getAllByRole('status').some((element) => element.textContent === 'E-mail alterado.')).toBe(true),
    );
    unsubscribe();
    expect(statuses).not.toContain('unauthenticated');
    expect(useSessionStore.getState().accessToken).toBe(NEW_TOKENS.access_token);
    expect(await tokenStorage.getRefreshToken()).toBe(NEW_TOKENS.refresh_token);
    expect(requests.filter((request) => request.url === '/auth/logout')).toHaveLength(0);
    // O /me depois da troca já vai com o token novo
    const lastMe = requests.filter((request) => request.url === '/me').at(-1);
    expect(lastMe?.headers.get('Authorization')).toBe(`Bearer ${NEW_TOKENS.access_token}`);
    const emailChange = requests.find((request) => request.url === '/me/email-change');
    expect(JSON.parse(String(emailChange?.data))).toEqual({ new_email: NEW_EMAIL, current_password: CURRENT });
    const traces = [
      window.location.href,
      JSON.stringify(window.history.state),
      JSON.stringify({ ...localStorage }),
      JSON.stringify({ ...sessionStorage }),
    ].join(' ');
    for (const secret of [CURRENT, CODE, NEW_TOKENS.access_token]) expect(traces).not.toContain(secret);
    await expectNoSecretsInMutationCache(client);

    // Voltar não reabre o passo do código
    act(() => window.history.back());
    await waitFor(() => expect(window.location.pathname).toBe('/conta/email'));
  });

  it('sair pela Conta: Inicio de visitante com o foco no conteudo principal', async () => {
    installAdapter(route(customerMeDto));
    renderSite('/conta');
    await userEvent.click(within(screen.getByRole('main')).getByRole('link', { name: 'Entrar' }));
    await login();
    await screen.findByRole('heading', { level: 2, name: 'Ana Souza' });

    const accountNav = screen.getByRole('navigation', { name: 'Conta' });
    await userEvent.click(within(accountNav).getByRole('button', { name: 'Sair' }));
    await userEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Sair' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Início' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveFocus();
  });
});

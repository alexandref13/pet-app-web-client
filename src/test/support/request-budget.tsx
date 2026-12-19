import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { focusManager, onlineManager } from '@tanstack/react-query';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { createQueryClient } from '@/app/query-client';
import { authHttpClient } from '@/data/datasource/auth-http-client';
import { httpClient } from '@/data/datasource/http-client';
import { tokenStorage } from '@/data/datasource/token-storage';
import { initialSessionState, useSessionStore } from '@/store/use-session-store';
import { BudgetHarness } from '@/test/support/budget-harness';
import { renderWithProviders } from '@/test/support/render-with-providers';

// Harness dos orçamentos de requisição (WEB-016: 3º uso, extraído do RequestBudget/AgendaRequestBudget): porteiro, sessão,
// layout, páginas e createQueryClient() reais; só o adapter HTTP é falso. Conta por "MÉTODO url" ou, com `withParams`,
// "MÉTODO url?a=1&b=2" (params ordenados). O relógio falso é só de Date (`vi.useFakeTimers({ toFake: ['Date'] })`).
export type Reply = { status: number; data?: unknown };
export type KeyOptions = { withParams?: boolean };

export const SECOND_MS = 1000;
export const MINUTE_MS = 60 * SECOND_MS;
export const STEP_MS = 31 * SECOND_MS;
export const START = new Date('2026-11-29T10:00:00Z').getTime();

let requests: InternalAxiosRequestConfig[] = [];
let clock = 0;

export function resetBudget(): void {
  requests = [];
  clock = 0;
}

export function keyOf(config: InternalAxiosRequestConfig, { withParams = false }: KeyOptions = {}): string {
  const base = `${(config.method ?? 'get').toUpperCase()} ${config.url}`;
  const params = (config.params ?? {}) as Record<string, unknown>;
  const query = Object.keys(params)
    .sort()
    .map((name) => `${name}=${String(params[name])}`)
    .join('&');
  return withParams && query ? `${base}?${query}` : base;
}

export function installAdapter(reply: (config: InternalAxiosRequestConfig) => Reply | Promise<Reply>): void {
  const adapter = async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
    requests.push(config);
    const { status, data } = await reply(config);
    const response = { status, statusText: '', headers: {}, config, data } as AxiosResponse;
    if (status >= 400) throw new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, {}, response);
    return response;
  };
  httpClient.defaults.adapter = adapter;
  authHttpClient.defaults.adapter = adapter;
}

export function uninstallAdapter(): void {
  httpClient.defaults.adapter = undefined;
  authHttpClient.defaults.adapter = undefined;
  focusManager.setFocused(undefined);
  onlineManager.setOnline(true);
}

export const mark = (): number => requests.length;

// As chaves enviadas depois de `from`, na ordem
export const since = (from: number, options?: KeyOptions): string[] =>
  requests.slice(from).map((config) => keyOf(config, options));

// As requisições (config completa) depois de `from`, na ordem (ex.: conferir cabeçalhos)
export const requestsSince = (from: number): InternalAxiosRequestConfig[] => requests.slice(from);

export const countOf = (keys: string[], key: string): number => keys.filter((entry) => entry === key).length;

export const settle = () => act(async () => new Promise((resolve) => setTimeout(resolve, 40)));

export const setNow = (offsetMs: number): void => {
  clock = offsetMs;
  vi.setSystemTime(START + offsetMs);
};
// +31 s: com o relógio congelado o 1º refetch deixaria o dado fresco pelo resto do fluxo
export const step = (): void => setNow(clock + STEP_MS);

export const returnToTab = () =>
  act(() => {
    focusManager.setFocused(false);
    focusManager.setFocused(true);
  });

export async function mountLoggedIn() {
  const user = userEvent.setup();
  // Sem sessão o site abre como visitante (WC-016): o formulário fica em /entrar
  renderWithProviders(<BudgetHarness />, { client: createQueryClient(), route: '/entrar' });
  await user.type(await screen.findByLabelText('E-mail'), 'lojista@petapp.local');
  await user.type(screen.getByLabelText('Senha'), 'senha-123');
  await user.click(screen.getByRole('button', { name: 'Entrar' }));
  await screen.findByRole('navigation', { name: 'Menu principal' });
  await settle();
  return user;
}

// Recarregar a página na mesma sessão (WEB-020), em `route`: o refresh token continua no armazenamento, o status volta a
// 'unknown' e o cache é novo (createQueryClient). A porta de push e o marcador do dono sobrevivem, como no navegador.
export async function mountReloaded(refreshToken = 'refresh-1', route = '/') {
  await tokenStorage.saveRefreshToken(refreshToken);
  useSessionStore.setState(initialSessionState);
  renderWithProviders(<BudgetHarness />, { client: createQueryClient(), route });
}

// Consultas do site (WC-013): a barra de abas e o h1 da página (espera a página chegar; páginas lazy e splash)
export const tabs = () => screen.getByRole('navigation', { name: 'Abas' });
export const findTitle = (name: string) => screen.findByRole('heading', { level: 1, name });

// Índice logo depois do GET /me mais recente (a partir de `from`): "depois do /me" do inventário. Espera o /me sair.
export async function markAfterMe(from = 0): Promise<number> {
  const indexOfMe = () => {
    for (let index = requests.length - 1; index >= from; index -= 1) if (keyOf(requests[index]) === 'GET /me') return index;
    return -1;
  };
  await waitFor(() => expect(indexOfMe()).toBeGreaterThanOrEqual(0));
  return indexOfMe() + 1;
}

import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { createQueryClient } from '@/app/query-client';
import { setupSessionBridge } from '@/app/setup-session-bridge';
import { initialSessionState, useSessionStore } from '@/store/use-session-store';
import { BudgetHarness } from '@/test/support/budget-harness';
import { installFakeReporter, type FakeReporter } from '@/test/support/error-reporter';
import { renderWithProviders } from '@/test/support/render-with-providers';
import { installAdapter, mark, requestsSince, resetBudget, settle, since, uninstallAdapter } from '@/test/support/request-budget';
import { resetSession } from '@/test/support/session';

// Inventário do visitante (WC-016): boot sem refresh token e as páginas do site sem nenhuma requisição, exceto
// Explorar (WC-003) e o Início (vitrine, WC-012): exatamente 1 GET /stores público (a mesma 1ª página), sem
// Authorization; e o perfil da loja (WC-004): o perfil e a 1ª página de serviços, também sem Authorization.
// Sessão, http-client, layout, páginas e createQueryClient() reais; só o adapter HTTP é falso.
const SITE_PAGES = [
  ['/agenda', 'Agenda'],
  ['/pets', 'Meus pets'],
  ['/pets/novo', 'Cadastrar pet'],
  ['/pets/3f2b8c1e-7d4a-4b9e-9c51-0a6d2e8f4b17', 'Meus pets'],
  ['/pets/3f2b8c1e-7d4a-4b9e-9c51-0a6d2e8f4b17/editar', 'Editar pet'],
  ['/conta', 'Conta'],
  ['/confirmar-email', 'Confirmar e-mail'],
  ['/lojas/5e110000-0000-4000-8000-000000000001/agendar?servico=3f2b8c1e-7d4a-4b9e-9c51-0a6d2e8f4b17', 'Agendar'],
] as const;

const STORE_ID = '5e110000-0000-4000-8000-000000000001';
const STORE_PROFILE = {
  id: STORE_ID,
  name: 'Loja Demo Pet App',
  image_url: null,
  address: null,
  phone: null,
  whatsapp: null,
  social: { instagram: null, tiktok: null, facebook: null, website: null },
  offers: { products: false, services: true },
};

const EMPTY_STORES_PAGE = { items: [], page: 0, size: 20, total_items: 0, total_pages: 0 };

describe('inventario de requisicoes do visitante', () => {
  let reporter: FakeReporter;

  beforeAll(() => {
    setupSessionBridge();
  });

  beforeEach(async () => {
    await resetSession();
    useSessionStore.setState(initialSessionState);
    resetBudget();
    installAdapter(() => ({ status: 500 }));
    reporter = installFakeReporter();
  });

  afterEach(() => {
    uninstallAdapter();
    reporter.restore();
  });

  it.each(SITE_PAGES)('boot frio em %s: pagina %s no layout, 0 requisicoes', async (route, title) => {
    renderWithProviders(<BudgetHarness />, { client: createQueryClient(), route });

    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Abas' })).toBeInTheDocument();
    await settle();

    expect(since(0)).toEqual([]);
    expect(reporter.userIds).toEqual([]);
    expect(reporter.captures).toEqual([]);
  });

  it('boot frio em /: 1 GET /stores?offers=services&page=0&size=20 (vitrine), sem Authorization; Explorar depois: 0', async () => {
    installAdapter((config) =>
      config.url === '/stores' ? { status: 200, data: EMPTY_STORES_PAGE } : { status: 500 },
    );
    renderWithProviders(<BudgetHarness />, { client: createQueryClient(), route: '/' });

    expect(await screen.findByRole('heading', { level: 1, name: 'Início' })).toBeInTheDocument();
    expect(await screen.findByText('Nenhuma loja com serviços por enquanto.')).toBeInTheDocument();
    await settle();

    expect(since(0, { withParams: true })).toEqual(['GET /stores?offers=services&page=0&size=20']);
    expect(requestsSince(0).map((config) => config.headers.Authorization)).toEqual([undefined]);
    const afterBoot = mark();

    await userEvent.click(within(screen.getByRole('navigation', { name: 'Abas' })).getByRole('link', { name: 'Explorar' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Explorar' })).toBeInTheDocument();
    await settle();

    expect(since(afterBoot)).toEqual([]);
    expect(reporter.userIds).toEqual([]);
    expect(reporter.captures).toEqual([]);
  });

  it('boot frio em /explorar: 1 GET /stores?offers=services&page=0&size=20, sem Authorization', async () => {
    installAdapter((config) =>
      config.url === '/stores' ? { status: 200, data: EMPTY_STORES_PAGE } : { status: 500 },
    );
    renderWithProviders(<BudgetHarness />, { client: createQueryClient(), route: '/explorar' });

    expect(await screen.findByRole('heading', { level: 1, name: 'Explorar' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { level: 2, name: 'Nenhuma loja com serviços' })).toBeInTheDocument();
    await settle();

    expect(since(0, { withParams: true })).toEqual(['GET /stores?offers=services&page=0&size=20']);
    expect(requestsSince(0).map((config) => config.headers.Authorization)).toEqual([undefined]);
    expect(reporter.userIds).toEqual([]);
    expect(reporter.captures).toEqual([]);
  });

  it('boot frio em /lojas/<id>: GET do perfil e da 1a pagina de servicos, sem Authorization', async () => {
    installAdapter((config) => {
      if (config.url === `/stores/${STORE_ID}`) return { status: 200, data: STORE_PROFILE };
      if (config.url === `/stores/${STORE_ID}/services`) return { status: 200, data: EMPTY_STORES_PAGE };
      return { status: 500 };
    });
    renderWithProviders(<BudgetHarness />, { client: createQueryClient(), route: `/lojas/${STORE_ID}` });

    expect(await screen.findByRole('heading', { level: 1, name: 'Loja Demo Pet App' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { level: 3, name: 'Nenhum serviço disponível' })).toBeInTheDocument();
    await settle();

    expect(since(0, { withParams: true })).toEqual([
      `GET /stores/${STORE_ID}`,
      `GET /stores/${STORE_ID}/services?page=0&size=20`,
    ]);
    expect(requestsSince(0).map((config) => config.headers.Authorization)).toEqual([undefined, undefined]);
    expect(reporter.captures).toEqual([]);
  });

  it('boot e as 5 abas visitadas pelo visitante: só o GET /stores (do Início, reaproveitado por Explorar)', async () => {
    installAdapter((config) =>
      config.url === '/stores' ? { status: 200, data: EMPTY_STORES_PAGE } : { status: 500 },
    );
    renderWithProviders(<BudgetHarness />, { client: createQueryClient(), route: '/' });
    await screen.findByRole('heading', { level: 1, name: 'Início' });
    await settle();
    const from = mark();
    const user = userEvent.setup();
    const tabs = screen.getByRole('navigation', { name: 'Abas' });

    for (const [name, title] of [
      ['Explorar', 'Explorar'],
      ['Agenda', 'Agenda'],
      ['Pets', 'Meus pets'],
      ['Conta', 'Conta'],
      ['Início', 'Início'],
    ] as const) {
      await user.click(within(tabs).getByRole('link', { name }));
      expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    }
    await settle();

    expect(from).toBe(1);
    expect(since(from)).toEqual([]);
    expect(since(0)).toEqual(['GET /stores']);
    expect(reporter.userIds).toEqual([]);
  });
});

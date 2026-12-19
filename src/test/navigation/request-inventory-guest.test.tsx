import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { createQueryClient } from '@/app/query-client';
import { setupSessionBridge } from '@/app/setup-session-bridge';
import { setupSessionSync } from '@/app/setup-session-sync';
import { tokenStorage } from '@/data/datasource/token-storage';
import type { StorePageDto, StoreProfileDto, StoreServicePageDto } from '@/data/dtos/store-dto';
import { initialSessionState, useSessionStore } from '@/store/use-session-store';
import { BudgetHarness } from '@/test/support/budget-harness';
import { installFakeReporter, type FakeReporter } from '@/test/support/error-reporter';
import { BACK_LABEL, LocationProbe } from '@/test/support/location-probe';
import { PET_ID } from '@/test/support/pets';
import { renderWithProviders } from '@/test/support/render-with-providers';
import {
  MINUTE_MS,
  SECOND_MS,
  findTitle,
  installAdapter,
  mark,
  requestsSince,
  resetBudget,
  setNow,
  settle,
  since,
  tabs,
  uninstallAdapter,
} from '@/test/support/request-budget';
import { resetSession } from '@/test/support/session';
import {
  SERVICE_ID,
  STORE_ID,
  bareStoreProfileDto,
  serviceDto,
  servicePageDto,
  storeDto,
  storePageDto,
  storeProfileDto,
} from '@/test/support/stores';

// Orçamento de requisições do visitante (WC-016, WC-003, WC-004, WC-012, WC-013): o nome de cada teste diz a lista
// exata de chamadas, e o teste falha com qualquer chamada a mais ou a menos. Boot sem refresh token e as páginas do site
// sem nenhuma requisição, exceto o Início (vitrine) e Explorar: exatamente 1 GET /stores público (a mesma 1ª página),
// sem Authorization; e o perfil da loja (WC-004): o perfil e a 1ª página de serviços, também sem Authorization.
// Sessão, http-client, layout, páginas e createQueryClient() reais (como o App); só o adapter HTTP é falso.
const SITE_PAGES = [
  ['/agenda', 'Agenda'],
  ['/pets', 'Meus pets'],
  ['/pets/novo', 'Cadastrar pet'],
  [`/pets/${PET_ID}`, 'Meus pets'],
  [`/pets/${PET_ID}/editar`, 'Editar pet'],
  ['/conta', 'Conta'],
  ['/confirmar-email', 'Confirmar e-mail'],
  [`/lojas/${STORE_ID}/agendar?servico=${SERVICE_ID}`, 'Agendar'],
] as const;

const SHOWCASE = 'GET /stores?offers=services&page=0&size=20';
const PROFILE = `GET /stores/${STORE_ID}`;
const SERVICES = `GET /stores/${STORE_ID}/services?page=0&size=20`;

const EMPTY_PAGE = { items: [], page: 0, size: 20, total_items: 0, total_pages: 0 };
const ONE_STORE_PAGE = storePageDto({ items: [storeDto] });

type Catalog = { stores?: StorePageDto; profile?: StoreProfileDto; services?: StoreServicePageDto };

// O catálogo público respondido pelo servidor falso; o resto é 500 (qualquer chamada fora do orçamento aparece na lista)
function installCatalog({ stores = EMPTY_PAGE, profile = bareStoreProfileDto, services = EMPTY_PAGE }: Catalog = {}) {
  installAdapter((config) => {
    if (config.url === '/stores') return { status: 200, data: stores };
    if (config.url === `/stores/${STORE_ID}`) return { status: 200, data: profile };
    if (config.url === `/stores/${STORE_ID}/services`) return { status: 200, data: services };
    return { status: 500 };
  });
}

function renderSite(route: string) {
  renderWithProviders(
    <>
      <BudgetHarness />
      <LocationProbe />
    </>,
    { client: createQueryClient(), route },
  );
}

const main = () => screen.getByRole('main');

describe('orcamento de requisicoes do visitante', () => {
  let reporter: FakeReporter;

  beforeAll(() => {
    setupSessionBridge();
    setupSessionSync();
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
    vi.useRealTimers();
  });

  describe('boot sem sessao', () => {
    it.each(SITE_PAGES)('em %s: pagina %s no layout, 0 chamadas', async (route, title) => {
      renderSite(route);

      expect(await findTitle(title)).toBeInTheDocument();
      expect(tabs()).toBeInTheDocument();
      await settle();

      expect(since(0)).toEqual([]);
      expect(reporter.userIds).toEqual([]);
      expect(reporter.captures).toEqual([]);
    });

    it(`em /: 1 chamada (${SHOWCASE}, a vitrine), sem Authorization; Explorar depois: 0`, async () => {
      installCatalog();
      renderSite('/');

      expect(await findTitle('Início')).toBeInTheDocument();
      expect(await screen.findByText('Nenhuma loja com serviços por enquanto.')).toBeInTheDocument();
      await settle();

      expect(since(0, { withParams: true })).toEqual([SHOWCASE]);
      expect(requestsSince(0).map((config) => config.headers.Authorization)).toEqual([undefined]);
      const afterBoot = mark();

      await userEvent.click(within(tabs()).getByRole('link', { name: 'Explorar' }));
      expect(await findTitle('Explorar')).toBeInTheDocument();
      await settle();

      expect(since(afterBoot)).toEqual([]);
      expect(reporter.userIds).toEqual([]);
      expect(reporter.captures).toEqual([]);
    });

    it(`em / com refresh token recusado: 2 chamadas (POST /auth/refresh 401 e so depois ${SHOWCASE})`, async () => {
      installAdapter((config) => {
        if (config.url === '/auth/refresh') {
          return { status: 401, data: { error: { code: 'INVALID_REFRESH_TOKEN', message: 'x', details: [] } } };
        }
        return config.url === '/stores' ? { status: 200, data: EMPTY_PAGE } : { status: 500 };
      });
      await tokenStorage.saveRefreshToken('refresh-velho');
      renderSite('/');

      expect(await findTitle('Início')).toBeInTheDocument();
      expect(await screen.findByText('Nenhuma loja com serviços por enquanto.')).toBeInTheDocument();
      await settle();

      // A sessão se resolve antes do site montar (splash): a vitrine só sai depois da resposta do refresh
      expect(since(0, { withParams: true })).toEqual(['POST /auth/refresh', SHOWCASE]);
      expect(requestsSince(0).map((config) => config.headers.Authorization)).toEqual([undefined, undefined]);
      expect(await tokenStorage.getRefreshToken()).toBeNull();
      expect(reporter.userIds).toEqual([]);
    });

    it('5 abas visitadas a partir de /: so o GET /stores do boot (reaproveitado por Explorar), 0 a mais', async () => {
      installCatalog();
      renderSite('/');
      await findTitle('Início');
      await settle();
      const from = mark();
      const user = userEvent.setup();

      for (const [name, title] of [
        ['Explorar', 'Explorar'],
        ['Agenda', 'Agenda'],
        ['Pets', 'Meus pets'],
        ['Conta', 'Conta'],
        ['Início', 'Início'],
      ] as const) {
        await user.click(within(tabs()).getByRole('link', { name }));
        expect(await findTitle(title)).toBeInTheDocument();
      }
      await settle();

      expect(from).toBe(1);
      expect(since(from)).toEqual([]);
      expect(since(0)).toEqual(['GET /stores']);
      expect(reporter.userIds).toEqual([]);
    });
  });

  describe('visitante no Explorar', () => {
    it(`boot em /explorar: 1 chamada (${SHOWCASE}), sem Authorization`, async () => {
      installCatalog();
      renderSite('/explorar');

      expect(await findTitle('Explorar')).toBeInTheDocument();
      expect(await screen.findByRole('heading', { level: 2, name: 'Nenhuma loja com serviços' })).toBeInTheDocument();
      await settle();

      expect(since(0, { withParams: true })).toEqual([SHOWCASE]);
      expect(requestsSince(0).map((config) => config.headers.Authorization)).toEqual([undefined]);
      expect(reporter.userIds).toEqual([]);
      expect(reporter.captures).toEqual([]);
    });

    it('busca "felino": 1 chamada (GET /stores?offers=services&page=0&q=felino&size=20), nenhuma por letra; limpar: 0', async () => {
      installCatalog({ stores: ONE_STORE_PAGE });
      renderSite('/explorar');
      const user = userEvent.setup();
      expect(await screen.findByRole('heading', { level: 2, name: 'Loja Demo Pet App' })).toBeInTheDocument();
      await settle();
      const from = mark();

      await user.type(within(main()).getByRole('searchbox', { name: 'Buscar pet shop' }), 'felino');
      await waitFor(() => expect(screen.getByTestId('search')).toHaveTextContent('?busca=felino'));
      await settle();

      expect(since(from, { withParams: true })).toEqual(['GET /stores?offers=services&page=0&q=felino&size=20']);
      const afterSearch = mark();

      // A 1ª página sem termo continua no cache (5 min): voltar a ela não pede nada
      await user.clear(within(main()).getByRole('searchbox', { name: 'Buscar pet shop' }));
      expect(await screen.findByRole('heading', { level: 2, name: 'Loja Demo Pet App' })).toBeInTheDocument();
      await waitFor(() => expect(screen.getByTestId('search')).toBeEmptyDOMElement());
      await settle();

      expect(since(afterSearch)).toEqual([]);
      expect(reporter.captures).toEqual([]);
    });
  });

  describe('perfil da loja', () => {
    it(`boot em /lojas/<id>: 2 chamadas (${PROFILE}, depois ${SERVICES}), sem Authorization`, async () => {
      installCatalog();
      renderSite(`/lojas/${STORE_ID}`);

      expect(await findTitle('Empório Felino')).toBeInTheDocument();
      expect(await screen.findByRole('heading', { level: 3, name: 'Nenhum serviço disponível' })).toBeInTheDocument();
      await settle();

      expect(since(0, { withParams: true })).toEqual([PROFILE, SERVICES]);
      expect(requestsSince(0).map((config) => config.headers.Authorization)).toEqual([undefined, undefined]);
      expect(reporter.captures).toEqual([]);
    });

    it(`Explorar → perfil → Voltar → mesmo perfil em < 5 min: 3 chamadas (${SHOWCASE}, ${PROFILE}, ${SERVICES}), 0 na volta e na reabertura`, async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      setNow(0);
      installCatalog({ stores: ONE_STORE_PAGE, profile: storeProfileDto, services: servicePageDto({ items: [serviceDto] }) });
      renderSite('/explorar');
      const user = userEvent.setup();
      const storeLink = () => screen.findByRole('link', { name: /Loja Demo Pet App/ });

      await user.click(await storeLink());
      expect(await findTitle('Loja Demo Pet App')).toBeInTheDocument();
      expect(await screen.findByRole('link', { name: 'Agendar Banho' })).toBeInTheDocument();
      await settle();

      expect(since(0, { withParams: true })).toEqual([SHOWCASE, PROFILE, SERVICES]);
      const afterFirstVisit = mark();

      setNow(MINUTE_MS);
      await user.click(screen.getByRole('button', { name: BACK_LABEL }));
      expect(await findTitle('Explorar')).toBeInTheDocument();
      setNow(4 * MINUTE_MS);
      await user.click(await storeLink());
      expect(await findTitle('Loja Demo Pet App')).toBeInTheDocument();
      expect(within(main()).getByRole('link', { name: 'Agendar Banho' })).toBeInTheDocument();
      await settle();

      expect(since(afterFirstVisit)).toEqual([]);
      expect(reporter.captures).toEqual([]);
    });

    it(`mesmo caminho depois de 5 min (catalogo vencido): a volta refaz ${SHOWCASE} e a reabertura ${PROFILE} e ${SERVICES}, 1 vez cada`, async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      setNow(0);
      installCatalog({ stores: ONE_STORE_PAGE, profile: storeProfileDto, services: servicePageDto({ items: [serviceDto] }) });
      renderSite('/explorar');
      const user = userEvent.setup();
      const storeLink = () => screen.findByRole('link', { name: /Loja Demo Pet App/ });

      await user.click(await storeLink());
      expect(await screen.findByRole('link', { name: 'Agendar Banho' })).toBeInTheDocument();
      await settle();
      const afterFirstVisit = mark();

      setNow(5 * MINUTE_MS + SECOND_MS);
      await user.click(screen.getByRole('button', { name: BACK_LABEL }));
      expect(await findTitle('Explorar')).toBeInTheDocument();
      await settle();
      await user.click(await storeLink());
      expect(await findTitle('Loja Demo Pet App')).toBeInTheDocument();
      await settle();

      expect(since(afterFirstVisit, { withParams: true })).toEqual([SHOWCASE, PROFILE, SERVICES]);
    });
  });
});

import type { InternalAxiosRequestConfig } from 'axios';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { createQueryClient } from '@/app/query-client';
import { setupSessionBridge } from '@/app/setup-session-bridge';
import { setupSessionSync } from '@/app/setup-session-sync';
import { tokenStorage } from '@/data/datasource/token-storage';
import { BudgetHarness } from '@/test/support/budget-harness';
import { installFakeReporter, type FakeReporter } from '@/test/support/error-reporter';
import { appointmentDto, appointmentPageDto } from '@/test/support/appointments';
import { PET_ID, petDto } from '@/test/support/pets';
import { renderWithProviders } from '@/test/support/render-with-providers';
import {
  MINUTE_MS,
  SECOND_MS,
  findTitle,
  installAdapter,
  keyOf,
  mark,
  mountReloaded,
  requestsSince,
  resetBudget,
  setNow,
  settle,
  since,
  tabs,
  uninstallAdapter,
  type Reply,
} from '@/test/support/request-budget';
import { customerMeDto, resetSession, tokenResponseDto } from '@/test/support/session';
import {
  SERVICE_ID,
  STORE_ID,
  serviceDto,
  servicePageDto,
  storeDto,
  storePageDto,
  storeProfileDto,
} from '@/test/support/stores';
import { addDaysToIsoDate } from '@/shared/utils/iso-date';
import { saoPauloLocalToInstant } from '@/shared/utils/sao-paulo-time';

// Orçamento de requisições do cliente logado (WC-012, WC-013): o nome de cada teste diz a lista exata de chamadas, e o
// teste falha com qualquer chamada a mais ou a menos. Cada bloco do Início lê a query de quem é dono dela (o /me, Pets,
// Agenda e Explorar), então o Início faz só os 4 GETs e as abas reaproveitam o cache dentro da janela de frescor.
// Sessão (refresh real, com rotação de token), http-client, layout, páginas e createQueryClient() reais, como o App;
// só o adapter HTTP é falso.
const REFRESH = 'POST /auth/refresh';
const LOGIN = 'POST /auth/login';
const ME = 'GET /me';
const PETS = 'GET /me/pets';
const UPCOMING = 'GET /me/appointments?page=0&scope=upcoming&size=20';
const SHOWCASE = 'GET /stores?offers=services&page=0&size=20';

const REPLIES: Record<string, unknown> = {
  '/auth/logout': null,
  '/me': customerMeDto,
  '/me/pets': [petDto],
  '/me/appointments': appointmentPageDto([appointmentDto()]),
  '/stores': storePageDto({ items: [storeDto] }),
};

// Agendamento (WC-005): a 1ª janela de disponibilidade (15 dias a partir de hoje) com horários só em 5/12
const BOOKING_NOW = '2026-12-01T12:00:00Z';
const SERVICE_PATH = `/stores/${STORE_ID}/services/${SERVICE_ID}`;
const PROFILE = `GET /stores/${STORE_ID}`;
const PROFILE_SERVICES = `GET /stores/${STORE_ID}/services?page=0&size=20`;
const BOOKING_SERVICES = `GET /stores/${STORE_ID}/services?page=0&size=50`;
const PROFESSIONALS = `GET ${SERVICE_PATH}/professionals`;
const AVAILABILITY = `GET ${SERVICE_PATH}/availability?from=2026-12-01&to=2026-12-15`;
const PET_AGENDA = `GET /me/appointments?page=0&pet_id=${PET_ID}&scope=upcoming&size=50`;

function slotOn(date: string, localTime: string) {
  const startsAt = saoPauloLocalToInstant(date, localTime) ?? '';
  return { starts_at: startsAt, ends_at: new Date(Date.parse(startsAt) + 45 * MINUTE_MS).toISOString(), local_time: localTime };
}

function availabilityOf(config: InternalAxiosRequestConfig) {
  const { from, to } = config.params as { from: string; to: string };
  const days = [];
  for (let date = from; date <= to; date = addDaysToIsoDate(date, 1)) {
    days.push({ date, slots: date === '2026-12-05' ? [slotOn(date, '09:00'), slotOn(date, '10:30')] : [] });
  }
  return { time_zone: 'America/Sao_Paulo', days };
}

const BOOKING_ROUTES: Record<string, Body> = {
  // Cliente pronto para agendar (e-mail confirmado e um pet): o portão da conta não abre o checklist
  '/me': { ...customerMeDto, pet_ids: [PET_ID] },
  // A mesma URL serve o perfil (size 20) e a busca do serviço no agendamento (size 50)
  [`/stores/${STORE_ID}`]: storeProfileDto,
  [`/stores/${STORE_ID}/services`]: (config: InternalAxiosRequestConfig) => ({
    ...servicePageDto({ items: [serviceDto] }),
    size: (config.params as { size: number }).size,
  }),
  [`${SERVICE_PATH}/professionals`]: { professional_mode: 'OFF', items: [] },
  [`${SERVICE_PATH}/availability`]: availabilityOf,
  // Agenda do pet (esconde horários em que ele já está ocupado) e a lista de Próximos usam a mesma URL
  '/me/appointments': (config: InternalAxiosRequestConfig) =>
    (config.params as { pet_id?: string }).pet_id
      ? { items: [], page: 0, size: 50, total_items: 0, total_pages: 0 }
      : appointmentPageDto([appointmentDto()]),
};

const unauthorized: Reply = { status: 401, data: { error: { code: 'UNAUTHORIZED', message: 'x', details: [] } } };

type Body = unknown | ((config: InternalAxiosRequestConfig) => unknown);

// Servidor falso com a sessão de verdade: cada login/refresh emite um access token novo (access-1, access-2, …) e só o
// último vale; as rotas da conta respondem 401 a um token velho (é assim que o access token "expira" para o cliente).
// `routes` acrescenta ou troca respostas por caminho exato; o resto é 500 (e aparece na lista de chamadas).
function installServer(routes: Record<string, Body> = {}) {
  const replies: Record<string, Body> = { ...REPLIES, ...routes };
  let issued = 0;
  let validToken: string | null = null;
  const issue = (): Reply => {
    issued += 1;
    validToken = `access-${issued}`;
    return { status: 200, data: { ...tokenResponseDto, access_token: validToken, refresh_token: `refresh-${issued}` } };
  };
  // 401 segurado (WC-013): a resposta de token velho para `heldUrl` só sai depois que o servidor recebe a 1ª requisição
  // com o token novo, isto é, depois que o refresh terminou e a sessão já tem o access novo
  let heldUrl: string | null = null;
  let releaseHeld: (() => void) | null = null;
  let releasedAfterRefresh = false;
  installAdapter(async (config: InternalAxiosRequestConfig) => {
    const url = config.url ?? '';
    if (url === '/auth/refresh' || url === '/auth/login') return issue();
    const isAccountRoute = url.startsWith('/me');
    if (isAccountRoute && config.headers.Authorization !== `Bearer ${validToken}`) {
      if (url === heldUrl) {
        heldUrl = null;
        await new Promise<void>((resolve) => {
          releaseHeld = resolve;
        });
      }
      return unauthorized;
    }
    if (isAccountRoute && releaseHeld) {
      const release = releaseHeld;
      releaseHeld = null;
      releasedAfterRefresh = true;
      release();
    }
    if (!Object.hasOwn(replies, url)) return { status: 500 };
    const body = replies[url];
    return { status: 200, data: typeof body === 'function' ? (body as (request: InternalAxiosRequestConfig) => unknown)(config) : body };
  });
  return {
    // O access token atual deixa de valer no servidor (expirou); o refresh token continua bom
    expireAccessToken: () => {
      validToken = null;
    },
    holdStaleReplyOf: (url: string) => {
      heldUrl = url;
    },
    wasReleasedAfterRefresh: () => releasedAfterRefresh,
  };
}

async function findHomeSections() {
  expect(await screen.findByRole('heading', { level: 3, name: 'Banho · Thor' })).toBeInTheDocument();
  expect(await screen.findByText('Você tem 1 pet cadastrado')).toBeInTheDocument();
  expect(await screen.findByRole('heading', { level: 3, name: 'Loja Demo Pet App' })).toBeInTheDocument();
  expect(await screen.findByText('Olá, Ana!')).toBeInTheDocument();
}

async function openTab(user: ReturnType<typeof userEvent.setup>, name: string, title: string) {
  await user.click(within(tabs()).getByRole('link', { name }));
  expect(await findTitle(title)).toBeInTheDocument();
}

// As chamadas depois de `from`: a primeira na posição exata e o resto como multiconjunto (a ordem entre GETs paralelos
// segue a ordem de montagem, que não é contrato). Qualquer chamada a mais, a menos ou repetida falha.
function expectCalls(from: number, first: string, parallel: string[]) {
  const calls = since(from, { withParams: true });
  expect(calls[0]).toBe(first);
  expect(calls.slice(1).sort()).toEqual([...parallel].sort());
}

describe('orcamento de requisicoes do cliente logado', () => {
  let reporter: FakeReporter;

  beforeAll(() => {
    setupSessionBridge();
    setupSessionSync();
  });

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    setNow(0);
    await resetSession();
    resetBudget();
    reporter = installFakeReporter();
  });

  afterEach(() => {
    uninstallAdapter();
    reporter.restore();
    vi.useRealTimers();
  });

  describe('boot com sessao', () => {
    it(`em /: 5 chamadas — ${REFRESH} e so depois ${ME}, ${PETS}, ${UPCOMING}, ${SHOWCASE}`, async () => {
      installServer();
      await mountReloaded('refresh-0');

      await findHomeSections();
      await settle();

      expectCalls(0, REFRESH, [ME, PETS, UPCOMING, SHOWCASE]);
      // O refresh vai sem Bearer, com o token guardado no corpo; a rotação fica guardada para a próxima recarga
      const [refresh, ...gets] = requestsSince(0);
      expect(refresh.headers.Authorization).toBeUndefined();
      expect(JSON.parse(String(refresh.data))).toEqual({ refresh_token: 'refresh-0' });
      expect(await tokenStorage.getRefreshToken()).toBe('refresh-1');
      // As rotas da conta levam o access token novo
      const accountGets = gets.filter((config) => config.url?.startsWith('/me'));
      expect(accountGets.map((config) => config.headers.Authorization)).toEqual(Array(3).fill('Bearer access-1'));
      expect(reporter.userIds).toEqual(['user-1']);
      expect(reporter.captures).toEqual([]);
    });

    it(`em /conta: 2 chamadas (${REFRESH}, ${ME})`, async () => {
      installServer();
      await mountReloaded('refresh-0', '/conta');

      expect(await findTitle('Conta')).toBeInTheDocument();
      expect(await screen.findByText('cliente@petapp.local')).toBeInTheDocument();
      await settle();

      expect(since(0, { withParams: true })).toEqual([REFRESH, ME]);
      expect(reporter.captures).toEqual([]);
    });

    it(`access token expirado com 3 GETs da conta em paralelo: 1 ${REFRESH}, cada GET repetido 1 vez, mais a vitrine (8 chamadas)`, async () => {
      const server = installServer();
      await mountReloaded('refresh-0', '/conta');
      await findTitle('Conta');
      await screen.findByText('cliente@petapp.local');
      await settle();
      const from = mark();
      const user = userEvent.setup();

      // 6 min depois o /me (5 min) venceu, e Pets/Agenda nunca foram pedidos: o Início dispara 3 GETs da conta com o
      // token velho; o 1º 401 renova a sessão e os outros só repetem com o token novo (refresh single-flight)
      setNow(6 * MINUTE_MS);
      server.expireAccessToken();
      await openTab(user, 'Início', 'Início');
      await findHomeSections();
      await settle();

      const calls = since(from, { withParams: true });
      expect(calls.filter((key) => key === REFRESH)).toHaveLength(1);
      expect([...calls].sort()).toEqual([ME, ME, PETS, PETS, UPCOMING, UPCOMING, REFRESH, SHOWCASE].sort());
      // Antes do refresh só o token velho; depois dele só o novo
      const sent = requestsSince(from);
      const refreshAt = sent.findIndex((config) => keyOf(config) === REFRESH);
      const tokensOf = (list: InternalAxiosRequestConfig[]) =>
        list.filter((config) => config.url?.startsWith('/me')).map((config) => config.headers.Authorization);
      expect(new Set(tokensOf(sent.slice(0, refreshAt)))).toEqual(new Set(['Bearer access-1']));
      expect(tokensOf(sent.slice(refreshAt + 1))).toEqual(Array(3).fill('Bearer access-2'));
      expect(reporter.captures).toEqual([]);
    });
    it(`401 de token velho que chega depois do refresh terminar: so repete com o token novo, 1 ${REFRESH} no total`, async () => {
      const server = installServer();
      await mountReloaded('refresh-0', '/conta');
      await findTitle('Conta');
      await screen.findByText('cliente@petapp.local');
      await settle();
      const from = mark();
      const user = userEvent.setup();

      // O GET da Agenda sai com o token velho, mas o 401 dele só volta quando o refresh do /me e de Pets já acabou:
      // o interceptor vê que a sessão já tem outro token e só repete (um 2º refresh reusaria o refresh token)
      setNow(6 * MINUTE_MS);
      server.expireAccessToken();
      server.holdStaleReplyOf('/me/appointments');
      await openTab(user, 'Início', 'Início');
      await findHomeSections();
      await settle();

      expect(server.wasReleasedAfterRefresh()).toBe(true);
      const calls = since(from, { withParams: true });
      expect(calls.filter((key) => key === REFRESH)).toHaveLength(1);
      expect([...calls].sort()).toEqual([ME, ME, PETS, PETS, UPCOMING, UPCOMING, REFRESH, SHOWCASE].sort());
      const upcoming = requestsSince(from).filter((config) => config.url === '/me/appointments');
      expect(upcoming.map((config) => config.headers.Authorization)).toEqual(['Bearer access-1', 'Bearer access-2']);
      // Boot emitiu refresh-1; a renovação única, refresh-2
      expect(await tokenStorage.getRefreshToken()).toBe('refresh-2');
      expect(reporter.captures).toEqual([]);
    });
  });

  it(`entrar → Inicio: 5 chamadas — ${LOGIN} e so depois ${ME}, ${PETS}, ${UPCOMING}, ${SHOWCASE}`, async () => {
    installServer();
    renderWithProviders(<BudgetHarness />, { client: createQueryClient(), route: '/entrar' });
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText('E-mail'), 'cliente@petapp.local');
    await user.type(screen.getByLabelText('Senha'), 'senha-123');
    await settle();
    expect(since(0)).toEqual([]);

    await user.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await findTitle('Início')).toBeInTheDocument();
    await findHomeSections();
    await settle();

    expectCalls(0, LOGIN, [ME, PETS, UPCOMING, SHOWCASE]);
    expect(await tokenStorage.getRefreshToken()).toBe('refresh-1');
    expect(reporter.captures).toEqual([]);
  });

  describe('abas dentro da janela de cache', () => {
    it(`Pets → Agenda → Pets → Agenda, 2a visita dentro da janela (Agenda 29 s depois): 2 chamadas (${PETS}, ${UPCOMING}), 0 na 2a visita`, async () => {
      installServer();
      await mountReloaded('refresh-0', '/conta');
      await findTitle('Conta');
      await settle();
      const from = mark();
      const user = userEvent.setup();

      setNow(5 * SECOND_MS);
      await openTab(user, 'Pets', 'Meus pets');
      expect(await screen.findByRole('heading', { name: 'Thor' })).toBeInTheDocument();
      setNow(10 * SECOND_MS);
      await openTab(user, 'Agenda', 'Agenda');
      expect(await screen.findByText(/Banho/)).toBeInTheDocument();
      await settle();
      expect(since(from, { withParams: true })).toEqual([PETS, UPCOMING]);
      const afterFirstVisit = mark();

      // A lista de Próximos (FRESHNESS.live, 30 s) é a mais curta: 29 s depois de pedida ainda vale
      setNow(25 * SECOND_MS);
      await openTab(user, 'Pets', 'Meus pets');
      setNow(39 * SECOND_MS);
      await openTab(user, 'Agenda', 'Agenda');
      await settle();

      expect(since(afterFirstVisit)).toEqual([]);
      expect(reporter.captures).toEqual([]);
    });

    it(`Agenda reaberta depois de 30 s: 1 chamada (${UPCOMING}); Pets em < 5 min: 0`, async () => {
      installServer();
      await mountReloaded('refresh-0', '/conta');
      await findTitle('Conta');
      await settle();
      const user = userEvent.setup();
      await openTab(user, 'Pets', 'Meus pets');
      await openTab(user, 'Agenda', 'Agenda');
      await settle();
      const afterFirstVisit = mark();

      setNow(31 * SECOND_MS);
      await openTab(user, 'Pets', 'Meus pets');
      await openTab(user, 'Agenda', 'Agenda');
      await settle();

      expect(since(afterFirstVisit, { withParams: true })).toEqual([UPCOMING]);
    });

    it(`Pets reaberta depois de 5 min (FRESHNESS.profile): 1 chamada (${PETS})`, async () => {
      installServer();
      await mountReloaded('refresh-0', '/conta');
      await findTitle('Conta');
      await settle();
      const user = userEvent.setup();
      await openTab(user, 'Pets', 'Meus pets');
      await openTab(user, 'Agenda', 'Agenda');
      await settle();
      const afterFirstVisit = mark();

      setNow(5 * MINUTE_MS + SECOND_MS);
      await openTab(user, 'Pets', 'Meus pets');
      await settle();

      expect(since(afterFirstVisit, { withParams: true })).toEqual([PETS]);
    });

    it('do Inicio: Explorar, Agenda, Pets e de volta ao Inicio em 20 s: 0 chamadas', async () => {
      installServer();
      await mountReloaded('refresh-0');
      await findHomeSections();
      await settle();
      const from = mark();
      const user = userEvent.setup();
      // 20 s depois do boot: tudo ainda fresco (o mais curto é a lista de Próximos, FRESHNESS.live = 30 s)
      setNow(20 * SECOND_MS);

      await openTab(user, 'Explorar', 'Explorar');
      await openTab(user, 'Agenda', 'Agenda');
      await openTab(user, 'Pets', 'Meus pets');
      await openTab(user, 'Início', 'Início');
      await settle();

      expect(since(from)).toEqual([]);
      expect(reporter.captures).toEqual([]);
    });
  });

  it(`agendamento, perfil → passo 1 → 2 → 3: ${ME} (conferência da conta), ${PROFESSIONALS}, ${PETS} (serviço vem do cache do perfil); depois ${AVAILABILITY} e ${PET_AGENDA}; passo 3: 0`, async () => {
    vi.setSystemTime(new Date(BOOKING_NOW));
    installServer(BOOKING_ROUTES);
    await mountReloaded('refresh-0', `/lojas/${STORE_ID}`);
    expect(await findTitle('Loja Demo Pet App')).toBeInTheDocument();
    const book = await screen.findByRole('link', { name: 'Agendar Banho' });
    await settle();
    expectCalls(0, REFRESH, [ME, PROFILE, PROFILE_SERVICES]);
    const atProfile = mark();
    const user = userEvent.setup();

    await user.click(book);
    expect(await screen.findByRole('heading', { level: 1, name: 'Para quem é o agendamento?' })).toBeInTheDocument();
    await user.click(await screen.findByRole('radio', { name: /^Thor/ }));
    await settle();
    // O portão da conta (WC-006) sempre confere o /me ao abrir, mesmo fresco; o serviço nasce do cache do perfil
    // (serviços size 20 + nome da loja), sem a busca própria do agendamento (size 50)
    expect(since(atProfile, { withParams: true }).sort()).toEqual([ME, PETS, PROFESSIONALS].sort());
    const atStep1 = mark();

    await user.click(screen.getAllByRole('button', { name: 'Continuar' })[0]);
    expect(await findTitle('Escolha o dia e o horário')).toBeInTheDocument();
    await user.click(await screen.findByRole('radio', { name: '10:30, sábado, 5 de dezembro' }));
    await settle();
    expect(since(atStep1, { withParams: true }).sort()).toEqual([AVAILABILITY, PET_AGENDA].sort());
    const atStep2 = mark();

    await user.click(screen.getAllByRole('button', { name: 'Continuar' })[0]);
    expect(await findTitle('Confira e confirme')).toBeInTheDocument();
    await settle();

    expect(since(atStep2)).toEqual([]);
    expect(reporter.captures).toEqual([]);
  });

  it(`agendamento aberto direto pelo link (sem cache do perfil): ${ME}, ${BOOKING_SERVICES}, ${PROFESSIONALS}, ${PETS}`, async () => {
    vi.setSystemTime(new Date(BOOKING_NOW));
    installServer(BOOKING_ROUTES);
    await mountReloaded('refresh-0', `/lojas/${STORE_ID}/agendar?servico=${SERVICE_ID}`);
    expect(await screen.findByRole('heading', { level: 1, name: 'Para quem é o agendamento?' })).toBeInTheDocument();
    await screen.findByRole('radio', { name: /^Thor/ });
    await settle();

    // Contraste do teste acima: sem perfil em cache, o serviço é procurado na lista da loja (size 50)
    expectCalls(0, REFRESH, [ME, BOOKING_SERVICES, PETS, PROFESSIONALS]);
    expect(reporter.captures).toEqual([]);
  });

  it(`agendamento depois de 5 min no perfil (cache do catálogo vencido): ${ME}, ${BOOKING_SERVICES}, ${PROFESSIONALS}, ${PETS}`, async () => {
    vi.setSystemTime(new Date(BOOKING_NOW));
    installServer(BOOKING_ROUTES);
    await mountReloaded('refresh-0', `/lojas/${STORE_ID}`);
    expect(await findTitle('Loja Demo Pet App')).toBeInTheDocument();
    const book = await screen.findByRole('link', { name: 'Agendar Banho' });
    await settle();
    const atProfile = mark();
    vi.setSystemTime(new Date(new Date(BOOKING_NOW).getTime() + 5 * 60_000 + 1_000));
    const user = userEvent.setup();

    await user.click(book);
    expect(await screen.findByRole('heading', { level: 1, name: 'Para quem é o agendamento?' })).toBeInTheDocument();
    await screen.findByRole('radio', { name: /^Thor/ });
    await settle();

    // Seed só dentro da janela do catálogo: fora dela o agendamento procura o serviço de novo
    expect(since(atProfile, { withParams: true }).sort()).toEqual([ME, BOOKING_SERVICES, PETS, PROFESSIONALS].sort());
    expect(reporter.captures).toEqual([]);
  });

  it('Sair no Inicio: 2 chamadas (POST /auth/logout, GET /stores publico da vitrine), nenhum /me*', async () => {
    installServer();
    await mountReloaded('refresh-0');
    await findHomeSections();
    await settle();
    const from = mark();
    const user = userEvent.setup();

    await user.click(within(screen.getAllByRole('banner')[0]).getByRole('button', { name: 'Sair' }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Sair' }));

    expect(await screen.findByRole('heading', { level: 2, name: 'Entre ou crie uma conta' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Próximo agendamento' })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Meus pets' })).not.toBeInTheDocument();
    await settle();

    // O fim da sessão limpa o cache inteiro (useClearCacheOnSessionEnd): a vitrine, que continua montada, pede a
    // 1ª página pública de novo, sem Authorization
    expect(since(from, { withParams: true }).sort()).toEqual(['POST /auth/logout', SHOWCASE].sort());
    const stores = requestsSince(from).filter((config) => config.url === '/stores');
    expect(stores.map((config) => config.headers.Authorization)).toEqual([undefined]);
  });
});

import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { setupSessionBridge } from '@/app/setup-session-bridge';
import { installFakeReporter, type FakeReporter } from '@/test/support/error-reporter';
import { appointmentDto, appointmentPageDto } from '@/test/support/appointments';
import { petDto } from '@/test/support/pets';
import {
  installAdapter,
  mark,
  mountReloaded,
  requestsSince,
  resetBudget,
  setNow,
  settle,
  since,
  uninstallAdapter,
} from '@/test/support/request-budget';
import { customerMeDto, resetSession, tokenResponseDto } from '@/test/support/session';
import { storeDto, storePageDto } from '@/test/support/stores';

// Inventário do cliente logado no Início (WC-012): cada bloco lê a query de quem é dono dela (o /me, Pets, Agenda e
// Explorar), então o boot em / faz só os 4 GETs (mais o refresh da sessão) e visitar Explorar, Agenda, Pets e voltar
// ao Início dentro de 30 s não faz nenhum. Sessão, http-client, layout, páginas e createQueryClient() reais; só o
// adapter HTTP é falso.
const REPLIES: Record<string, unknown> = {
  '/auth/refresh': tokenResponseDto,
  '/auth/logout': null,
  '/me': customerMeDto,
  '/me/pets': [petDto],
  '/me/appointments': appointmentPageDto([appointmentDto()]),
  '/stores': storePageDto({ items: [storeDto] }),
};

describe('inventario de requisicoes do cliente no Inicio', () => {
  let reporter: FakeReporter;

  beforeAll(() => {
    setupSessionBridge();
  });

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    setNow(0);
    await resetSession();
    resetBudget();
    installAdapter((config) => {
      const url = config.url ?? '';
      return Object.hasOwn(REPLIES, url) ? { status: 200, data: REPLIES[url] } : { status: 500 };
    });
    reporter = installFakeReporter();
  });

  afterEach(() => {
    uninstallAdapter();
    reporter.restore();
    vi.useRealTimers();
  });

  it('boot em /: refresh + GET /me, /me/pets, /me/appointments (upcoming, 20) e /stores (1a pagina de servicos)', async () => {
    await mountReloaded();

    expect(await screen.findByRole('heading', { level: 3, name: 'Banho · Thor' })).toBeInTheDocument();
    expect(await screen.findByText('Você tem 1 pet cadastrado')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { level: 3, name: 'Loja Demo Pet App' })).toBeInTheDocument();
    expect(await screen.findByText('Olá, Ana!')).toBeInTheDocument();
    await settle();

    expect(since(0, { withParams: true }).sort()).toEqual(
      [
        'GET /me',
        'GET /me/appointments?page=0&scope=upcoming&size=20',
        'GET /me/pets',
        'GET /stores?offers=services&page=0&size=20',
        'POST /auth/refresh',
      ].sort(),
    );
    // As rotas da conta levam o Bearer da sessão restaurada
    const meRequests = requestsSince(0).filter((config) => config.url?.startsWith('/me'));
    expect(meRequests.map((config) => config.headers.Authorization)).toEqual(Array(3).fill('Bearer access-1'));
    expect(reporter.captures).toEqual([]);
  });

  it('Explorar, Agenda, Pets e de volta ao Inicio dentro de 30 s: 0 requisicoes', async () => {
    await mountReloaded();
    await screen.findByRole('heading', { level: 3, name: 'Banho · Thor' });
    await screen.findByText('Você tem 1 pet cadastrado');
    await screen.findByRole('heading', { level: 3, name: 'Loja Demo Pet App' });
    await settle();
    const from = mark();
    const user = userEvent.setup();
    const tabs = screen.getByRole('navigation', { name: 'Abas' });
    // 20 s depois do boot: tudo ainda fresco (o mais curto é a lista de Próximos, FRESHNESS.live = 30 s)
    setNow(20_000);

    for (const [name, title] of [
      ['Explorar', 'Explorar'],
      ['Agenda', 'Agenda'],
      ['Pets', 'Meus pets'],
      ['Início', 'Início'],
    ] as const) {
      await user.click(within(tabs).getByRole('link', { name }));
      expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    }
    await settle();

    expect(since(from)).toEqual([]);
    expect(reporter.captures).toEqual([]);
  });

  it('Sair no Inicio: as secoes da conta somem; depois do logout nenhum /me*, so a vitrine publica de novo', async () => {
    await mountReloaded();
    await screen.findByRole('heading', { level: 3, name: 'Banho · Thor' });
    await screen.findByRole('heading', { level: 3, name: 'Loja Demo Pet App' });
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
    expect(since(from, { withParams: true }).sort()).toEqual(
      ['GET /stores?offers=services&page=0&size=20', 'POST /auth/logout'].sort(),
    );
    const stores = requestsSince(from).filter((config) => config.url === '/stores');
    expect(stores.map((config) => config.headers.Authorization)).toEqual([undefined]);
  });
});

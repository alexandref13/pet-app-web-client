import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { createQueryClient } from '@/app/query-client';
import { setupSessionBridge } from '@/app/setup-session-bridge';
import { initialSessionState, useSessionStore } from '@/store/use-session-store';
import { BudgetHarness } from '@/test/support/budget-harness';
import { installFakeReporter, type FakeReporter } from '@/test/support/error-reporter';
import { renderWithProviders } from '@/test/support/render-with-providers';
import { installAdapter, mark, resetBudget, settle, since, uninstallAdapter } from '@/test/support/request-budget';
import { resetSession } from '@/test/support/session';

// Inventário do visitante (WC-016): boot sem refresh token e todas as páginas do site sem nenhuma requisição.
// Sessão, http-client, layout, páginas e createQueryClient() reais; só o adapter HTTP é falso.
const SITE_PAGES = [
  ['/', 'Início'],
  ['/explorar', 'Explorar'],
  ['/agenda', 'Agenda'],
  ['/pets', 'Meus pets'],
  ['/pets/novo', 'Cadastrar pet'],
  ['/pets/3f2b8c1e-7d4a-4b9e-9c51-0a6d2e8f4b17', 'Meus pets'],
  ['/pets/3f2b8c1e-7d4a-4b9e-9c51-0a6d2e8f4b17/editar', 'Editar pet'],
  ['/conta', 'Conta'],
  ['/confirmar-email', 'Confirmar e-mail'],
] as const;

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

  it('boot e as 5 abas visitadas pelo visitante: 0 requisicoes', async () => {
    renderWithProviders(<BudgetHarness />, { client: createQueryClient(), route: '/' });
    await screen.findByRole('heading', { level: 1, name: 'Início' });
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

    expect(from).toBe(0);
    expect(since(0)).toEqual([]);
    expect(reporter.userIds).toEqual([]);
  });
});

import { screen, within } from '@testing-library/react';
import { lazy } from 'react';
import { Route, Routes } from 'react-router';

import { GuestOnly } from '@/navigation/GuestOnly';
import { ROUTE_LOAD_ERROR_MESSAGE } from '@/shared/components/RouteErrorBoundary/RouteErrorBoundary';
import { initialSessionState, useSessionStore } from '@/store/use-session-store';
import { installFakeReporter, type FakeReporter } from '@/test/support/error-reporter';
import { renderWithProviders } from '@/test/support/render-with-providers';

// Criar conta é lazy desde a WC-011: o GuestOnly (fora do SiteLayout) tem o próprio Suspense e boundary
const Pending = lazy(() => new Promise<never>(() => undefined));
const Broken = lazy(() => Promise.reject(new Error('chunk falhou')));

function renderGuest(route: string) {
  return renderWithProviders(
    <Routes>
      <Route element={<GuestOnly />}>
        <Route path="/carregando" element={<Pending />} />
        <Route path="/quebrada" element={<Broken />} />
      </Route>
    </Routes>,
    { route },
  );
}

describe('GuestOnly com pagina lazy', () => {
  let fake: FakeReporter;
  beforeEach(() => {
    useSessionStore.setState({ ...initialSessionState, status: 'unauthenticated' });
    fake = installFakeReporter();
    // React registra o erro capturado no console
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    fake.restore();
    vi.restoreAllMocks();
  });

  it('enquanto o chunk chega: "Carregando" dentro de um main', () => {
    renderGuest('/carregando');

    expect(screen.getByRole('main')).toContainElement(screen.getByRole('status'));
    expect(screen.getByRole('status')).toHaveTextContent('Carregando');
  });

  it('chunk que falha mostra o erro em vez de derrubar a raiz', async () => {
    renderGuest('/quebrada');

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(ROUTE_LOAD_ERROR_MESSAGE);
    // Fora do SiteLayout: o erro fica dentro de um <main>, com um único h1
    const main = screen.getByRole('main');
    expect(main).toContainElement(alert);
    expect(within(main).getByRole('heading', { level: 1 })).toHaveTextContent('Erro ao carregar a página');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });
});

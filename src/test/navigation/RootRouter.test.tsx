import { screen } from '@testing-library/react';

import { RootRouter } from '@/navigation/RootRouter';
import { initialSessionState, useSessionStore } from '@/store/use-session-store';
import { renderWithProviders } from '@/test/support/render-with-providers';

vi.mock('@/app/use-bootstrap-session', () => ({
  useBootstrapSession: () => ({ isError: false, errorMessage: '', retry: vi.fn() }),
}));

describe('RootRouter', () => {
  beforeEach(() => {
    useSessionStore.setState(initialSessionState);
  });

  it('deve mostrar o carregamento enquanto a sessao e desconhecida', () => {
    renderWithProviders(<RootRouter />);

    expect(screen.getByRole('status')).toHaveTextContent('Carregando sessão');
  });

  it.each([
    ['/', 'Entrar'],
    ['/agenda', 'Entrar'],
    ['/entrar', 'Entrar'],
    ['/criar-conta', 'Criar conta'],
  ])('sem sessao, %s mostra a pagina %s', (route, title) => {
    useSessionStore.getState().clearSession();
    renderWithProviders(<RootRouter />, { route });

    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument();
  });

  it.each([
    ['/', 'Início'],
    ['/explorar', 'Explorar'],
    ['/agenda', 'Agenda'],
    ['/pets', 'Meus pets'],
    ['/conta', 'Conta'],
  ])('com sessao, %s abre %s dentro do layout do site', (route, title) => {
    useSessionStore.getState().setSession('access-1');
    renderWithProviders(<RootRouter />, { route });

    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Menu principal' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Abas' })).toBeInTheDocument();
  });

  it.each(['/entrar', '/criar-conta', '/qualquer'])('com sessao, %s vai para o Inicio', (route) => {
    useSessionStore.getState().setSession('access-1');
    renderWithProviders(<RootRouter />, { route });

    expect(screen.getByRole('heading', { level: 1, name: 'Início' })).toBeInTheDocument();
  });
});

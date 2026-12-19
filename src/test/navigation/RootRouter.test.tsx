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
    ['/esqueci-senha', 'Recuperar senha'],
    // Sem o e-mail da etapa 1 (URL direta) e sem a concessão em memória (recarregou): recomeça pela etapa 1
    ['/esqueci-senha/codigo', 'Recuperar senha'],
    ['/esqueci-senha/nova-senha', 'Recuperar senha'],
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

  it('sem sessao, recarregar a nova senha avisa que precisa de um novo codigo', () => {
    useSessionStore.getState().clearSession();
    renderWithProviders(<RootRouter />, { route: '/esqueci-senha/nova-senha' });

    expect(screen.getByRole('alert')).toHaveTextContent('Por segurança, peça um novo código para redefinir a senha.');
  });

  it.each(['/entrar', '/criar-conta', '/qualquer', '/esqueci-senha', '/esqueci-senha/codigo', '/esqueci-senha/nova-senha'])('com sessao, %s vai para o Inicio', (route) => {
    useSessionStore.getState().setSession('access-1');
    renderWithProviders(<RootRouter />, { route });

    expect(screen.getByRole('heading', { level: 1, name: 'Início' })).toBeInTheDocument();
  });
});

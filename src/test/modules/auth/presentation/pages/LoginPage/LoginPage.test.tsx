import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';

import { useLoginForm } from '@/modules/auth/controllers/use-login-form';
import { LoginPage } from '@/modules/auth/presentation/pages/LoginPage/LoginPage';
import { LocationProbe } from '@/test/support/location-probe';
import { renderWithProviders } from '@/test/support/render-with-providers';

vi.mock('@/modules/auth/controllers/use-login-form');

function mockController(overrides: Partial<ReturnType<typeof useLoginForm>> = {}) {
  const field = (name: string) => ({ name, onChange: vi.fn(), onBlur: vi.fn(), ref: vi.fn() });
  vi.mocked(useLoginForm).mockReturnValue({
    fields: { email: field('email'), password: field('password') } as never,
    errors: {},
    submit: vi.fn(),
    isSubmitting: false,
    formError: null,
    notice: null,
    focusPassword: false,
    returnState: {},
    ...overrides,
  });
}

describe('LoginPage', () => {
  it('deve ter a estrutura da pagina de entrar, com link para criar conta', () => {
    mockController();
    renderWithProviders(<LoginPage />);

    expect(screen.getByRole('heading', { level: 1, name: 'Entrar' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(document.title).toBe('Entrar · Pet App');
    expect(screen.getByText('Ainda não tem conta?')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Criar conta' })).toHaveAttribute('href', '/criar-conta');
    expect(screen.getByRole('link', { name: 'Esqueci minha senha' })).toHaveAttribute('href', '/esqueci-senha');
    expect(screen.getByLabelText('E-mail')).toHaveFocus();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('deve anunciar o aviso e o erro do formulario', () => {
    mockController({ notice: 'Sessão expirada. Faça login novamente.', formError: 'E-mail ou senha inválidos.' });
    renderWithProviders(<LoginPage />);

    const alerts = screen.getAllByRole('alert');
    expect(alerts[0]).toHaveTextContent('Sessão expirada. Faça login novamente.');
    expect(alerts[1]).toHaveTextContent('E-mail ou senha inválidos.');
  });

  it('deve focar a senha quando o e-mail ja vem preenchido', () => {
    mockController({ focusPassword: true });
    renderWithProviders(<LoginPage />);

    expect(screen.getByLabelText('Senha')).toHaveFocus();
  });

  it('a marca leva ao Inicio (o visitante sai sem o Voltar do navegador)', () => {
    mockController();
    renderWithProviders(<LoginPage />);

    expect(screen.getByRole('link', { name: 'Pet App' })).toHaveAttribute('href', '/');
  });

  it('Criar conta repassa a pagina de origem no estado de navegacao (WC-016)', async () => {
    mockController({ returnState: { from: '/pets?aba=2' } });
    renderWithProviders(
      <Routes>
        <Route path="/entrar" element={<LoginPage />} />
        <Route path="/criar-conta" element={<LocationProbe />} />
      </Routes>,
      { route: '/entrar' },
    );

    await userEvent.click(screen.getByRole('link', { name: 'Criar conta' }));

    expect(screen.getByTestId('pathname')).toHaveTextContent('/criar-conta');
    expect(JSON.parse(screen.getByTestId('location-state').textContent ?? '')).toEqual({ from: '/pets?aba=2' });
  });
});

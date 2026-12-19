import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';

import { useRegisterForm } from '@/modules/auth/controllers/use-register-form';
import { RegisterPage } from '@/modules/auth/presentation/pages/RegisterPage/RegisterPage';
import { LocationProbe } from '@/test/support/location-probe';
import { renderWithProviders } from '@/test/support/render-with-providers';

vi.mock('@/modules/auth/controllers/use-register-form');

function mockController(returnState: { from?: string } = {}) {
  const field = (name: string) => ({ name, onChange: vi.fn(), onBlur: vi.fn(), ref: vi.fn() });
  vi.mocked(useRegisterForm).mockReturnValue({
    fields: {
      name: field('name'),
      email: field('email'),
      phone: field('phone'),
      password: field('password'),
      passwordConfirmation: field('passwordConfirmation'),
      birthDate: field('birthDate'),
    } as never,
    errors: {},
    submit: vi.fn(),
    isSubmitting: false,
    formError: null,
    maxBirthDate: '2026-12-15',
    hasAddress: false,
    returnState,
  });
}

describe('RegisterPage', () => {
  it('deve ter o texto "Já tem conta?" antes do link para entrar', () => {
    mockController();
    renderWithProviders(<RegisterPage />);

    expect(screen.getByRole('heading', { level: 1, name: 'Criar conta' })).toBeInTheDocument();
    const label = screen.getByText('Já tem conta?');
    const link = screen.getByRole('link', { name: 'Entrar' });
    expect(link).toHaveAttribute('href', '/entrar');
    expect(label.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('a marca leva ao Inicio e Entrar repassa a pagina de origem (WC-016)', async () => {
    mockController({ from: '/agenda' });
    renderWithProviders(
      <Routes>
        <Route path="/criar-conta" element={<RegisterPage />} />
        <Route path="/entrar" element={<LocationProbe />} />
      </Routes>,
      { route: '/criar-conta' },
    );

    expect(screen.getByRole('link', { name: 'Pet App' })).toHaveAttribute('href', '/');
    await userEvent.click(screen.getByRole('link', { name: 'Entrar' }));

    expect(screen.getByTestId('pathname')).toHaveTextContent('/entrar');
    expect(JSON.parse(screen.getByTestId('location-state').textContent ?? '')).toEqual({ from: '/agenda' });
  });
});

import { screen } from '@testing-library/react';

import { useForgotPasswordForm } from '@/modules/auth/controllers/use-forgot-password-form';
import { ForgotPasswordPage } from '@/modules/auth/presentation/pages/ForgotPasswordPage/ForgotPasswordPage';
import { renderWithProviders } from '@/test/support/render-with-providers';

vi.mock('@/modules/auth/controllers/use-forgot-password-form');

function mockController(overrides: Partial<ReturnType<typeof useForgotPasswordForm>> = {}) {
  vi.mocked(useForgotPasswordForm).mockReturnValue({
    fields: { email: { name: 'email', onChange: vi.fn(), onBlur: vi.fn(), ref: vi.fn() } },
    errors: {},
    submit: vi.fn(),
    isSubmitting: false,
    formError: null,
    notice: null,
    ...overrides,
  });
}

describe('ForgotPasswordPage', () => {
  it('tem um h1 que e o titulo do documento, o e-mail focado e o link para entrar', () => {
    mockController();
    renderWithProviders(<ForgotPasswordPage />);

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: 'Recuperar senha' })).toBeInTheDocument();
    expect(document.title).toBe('Recuperar senha · Pet App');
    expect(screen.getByRole('form', { name: 'Recuperar senha' })).toBeInTheDocument();
    expect(
      screen.getByText('Informe o e-mail da sua conta. Se ele estiver cadastrado, enviaremos um código.'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('E-mail')).toHaveFocus();
    expect(screen.getByText('Lembrou a senha?')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('anuncia o aviso e o erro geral', () => {
    mockController({ notice: 'Por segurança, peça um novo código.', formError: 'Muitas tentativas.' });
    renderWithProviders(<ForgotPasswordPage />);

    const alerts = screen.getAllByRole('alert');
    expect(alerts[0]).toHaveTextContent('Por segurança, peça um novo código.');
    expect(alerts[1]).toHaveTextContent('Muitas tentativas.');
  });
});

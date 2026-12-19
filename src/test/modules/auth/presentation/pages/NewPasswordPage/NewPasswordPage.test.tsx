import { screen } from '@testing-library/react';
import { Route, Routes, useLocation } from 'react-router';

import { RESET_RESTART_NOTICE, useNewPasswordForm } from '@/modules/auth/controllers/use-new-password-form';
import { NewPasswordPage } from '@/modules/auth/presentation/pages/NewPasswordPage/NewPasswordPage';
import { renderWithProviders } from '@/test/support/render-with-providers';

vi.mock('@/modules/auth/controllers/use-new-password-form', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/modules/auth/controllers/use-new-password-form')>()),
  useNewPasswordForm: vi.fn(),
}));

function mockController(overrides: Partial<ReturnType<typeof useNewPasswordForm>> = {}) {
  const field = (name: string) => ({ name, onChange: vi.fn(), onBlur: vi.fn(), ref: vi.fn() });
  vi.mocked(useNewPasswordForm).mockReturnValue({
    fields: { newPassword: field('newPassword'), newPasswordConfirmation: field('newPasswordConfirmation') } as never,
    errors: {},
    submit: vi.fn(),
    isSubmitting: false,
    formError: null,
    email: 'ana@petapp.local',
    hasGrant: true,
    ...overrides,
  });
}

function StepOne() {
  const state = useLocation().state as { notice?: string } | null;
  return (
    <>
      <h1>Recuperar senha</h1>
      <p>{state?.notice}</p>
    </>
  );
}

function renderPage() {
  renderWithProviders(
    <Routes>
      <Route path="/esqueci-senha" element={<StepOne />} />
      <Route path="/esqueci-senha/nova-senha" element={<NewPasswordPage />} />
    </Routes>,
    { route: '/esqueci-senha/nova-senha' },
  );
}

describe('NewPasswordPage', () => {
  it('tem um h1, foca "Nova senha" e os dois campos pedem senha nova', () => {
    mockController();
    renderPage();

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: 'Nova senha' })).toBeInTheDocument();
    expect(document.title).toBe('Nova senha · Pet App');
    expect(screen.getByLabelText('Nova senha', { selector: 'input' })).toHaveFocus();
    expect(screen.getByLabelText('Nova senha', { selector: 'input' })).toHaveAttribute('autocomplete', 'new-password');
    expect(screen.getByLabelText('Confirmar nova senha')).toHaveAttribute('autocomplete', 'new-password');
    expect(screen.getByRole('button', { name: 'Salvar nova senha' })).toHaveAttribute('type', 'submit');
  });

  it('anuncia o erro geral', () => {
    mockController({ formError: 'Serviço indisponível.' });
    renderPage();

    expect(screen.getByRole('alert')).toHaveTextContent('Serviço indisponível.');
  });

  it('sem concessao (recarregou ou URL direta) volta para a etapa 1 com o aviso', () => {
    mockController({ hasGrant: false, email: '' });
    renderPage();

    expect(screen.getByRole('heading', { level: 1, name: 'Recuperar senha' })).toBeInTheDocument();
    expect(screen.getByText(RESET_RESTART_NOTICE)).toBeInTheDocument();
  });
});

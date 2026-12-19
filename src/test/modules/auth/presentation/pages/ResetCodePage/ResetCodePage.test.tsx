import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router';

import { useResetCodeForm } from '@/modules/auth/controllers/use-reset-code-form';
import { ResetCodePage } from '@/modules/auth/presentation/pages/ResetCodePage/ResetCodePage';
import { renderWithProviders } from '@/test/support/render-with-providers';

vi.mock('@/modules/auth/controllers/use-reset-code-form');

function mockController(overrides: Partial<ReturnType<typeof useResetCodeForm>> = {}) {
  vi.mocked(useResetCodeForm).mockReturnValue({
    codeField: { name: 'code', value: '', onChange: vi.fn(), onBlur: vi.fn(), ref: vi.fn() },
    errors: {},
    submit: vi.fn(),
    isSubmitting: false,
    resend: vi.fn(),
    isResending: false,
    secondsLeft: 59,
    isCoolingDown: true,
    resendAnnouncement: '',
    formError: null,
    notice: null,
    email: 'ana@petapp.local',
    hasEmail: true,
    ...overrides,
  });
}

function renderPage() {
  renderWithProviders(
    <Routes>
      <Route path="/esqueci-senha" element={<h1>Recuperar senha</h1>} />
      <Route path="/esqueci-senha/codigo" element={<ResetCodePage />} />
    </Routes>,
    { route: '/esqueci-senha/codigo' },
  );
}

describe('ResetCodePage', () => {
  it('tem um h1, o e-mail, as 6 caixas focadas, a espera do reenvio e o link para entrar', () => {
    mockController();
    renderPage();

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: 'Digite o código' })).toBeInTheDocument();
    expect(document.title).toBe('Digite o código · Pet App');
    expect(screen.getByText('ana@petapp.local')).toBeInTheDocument();
    expect(screen.getByText(/Código enviado para/)).toHaveTextContent('Código enviado para ana@petapp.local.');
    expect(screen.getAllByRole('textbox')).toHaveLength(6);
    expect(screen.getByRole('textbox', { name: 'Dígito 1 de 6' })).toHaveFocus();
    expect(screen.getByRole('group', { name: 'Código de verificação' })).toHaveAccessibleDescription(
      'Depois de 5 tentativas erradas, peça um novo código.',
    );
    expect(screen.getByRole('button', { name: 'Verificar código' })).toHaveAttribute('type', 'submit');
    expect(screen.getByRole('button', { name: 'Reenviar código em 0:59' })).toBeDisabled();
    expect(screen.getByRole('link', { name: 'Voltar para entrar' })).toHaveAttribute('href', '/entrar');
  });

  it('anuncia o aviso do envio e o erro geral', () => {
    mockController({ notice: 'Enviamos um código.', formError: 'Serviço indisponível.' });
    renderPage();

    const alerts = screen.getAllByRole('alert');
    expect(alerts[0]).toHaveTextContent('Enviamos um código.');
    expect(alerts[1]).toHaveTextContent('Serviço indisponível.');
  });

  it('sem e-mail (URL direta) volta para a etapa 1', () => {
    mockController({ email: '', hasEmail: false });
    renderPage();

    expect(screen.getByRole('heading', { level: 1, name: 'Recuperar senha' })).toBeInTheDocument();
  });
});

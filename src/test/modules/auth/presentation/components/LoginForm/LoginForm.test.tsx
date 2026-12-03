import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { LoginForm } from '@/modules/auth/presentation/components/LoginForm/LoginForm';
import { renderWithProviders } from '@/test/support/render-with-providers';

function field(name: string) {
  return { name, onChange: vi.fn(), onBlur: vi.fn(), ref: vi.fn() };
}

function renderForm(overrides: Partial<Parameters<typeof LoginForm>[0]> = {}) {
  return renderWithProviders(
    <LoginForm
      fields={{ email: field('email'), password: field('password') }}
      errors={{}}
      onSubmit={(event) => event.preventDefault()}
      isSubmitting={false}
      {...overrides}
    />,
  );
}

describe('LoginForm', () => {
  it('deve ter os campos com label, tipo e autocomplete', () => {
    renderForm();

    expect(screen.getByLabelText('E-mail')).toHaveAttribute('type', 'email');
    expect(screen.getByLabelText('E-mail')).toHaveAttribute('autocomplete', 'email');
    expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'password');
    expect(screen.getByLabelText('Senha')).toHaveAttribute('autocomplete', 'current-password');
    expect(screen.getByRole('button', { name: 'Entrar' })).toHaveAttribute('type', 'submit');
  });

  it('deve focar o e-mail ao montar', () => {
    renderForm();

    expect(screen.getByLabelText('E-mail')).toHaveFocus();
  });

  it('deve alternar a visibilidade da senha mantendo o valor', async () => {
    renderForm();
    const user = userEvent.setup();
    const password = screen.getByLabelText('Senha');
    await user.type(password, 'segredo');
    const toggle = screen.getByRole('button', { name: 'Mostrar senha' });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');

    await user.click(toggle);
    expect(password).toHaveAttribute('type', 'text');
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(password).toHaveValue('segredo');

    await user.click(toggle);
    expect(password).toHaveAttribute('type', 'password');
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
  });

  it('deve seguir a ordem de Tab: e-mail, senha, mostrar senha, entrar', async () => {
    renderForm();
    const user = userEvent.setup();

    await user.tab();
    expect(screen.getByLabelText('Senha')).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Mostrar senha' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Entrar' })).toHaveFocus();
  });

  it('deve mostrar os erros ligados aos campos', () => {
    renderForm({ errors: { email: { type: 'validate', message: 'Informe o e-mail.' } } });

    expect(screen.getByLabelText('E-mail')).toHaveAccessibleDescription('Informe o e-mail.');
  });

  it('deve marcar o botao como ocupado e desabilitado ao enviar', () => {
    renderForm({ isSubmitting: true });

    const button = screen.getByRole('button', { name: 'Entrar' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });
});

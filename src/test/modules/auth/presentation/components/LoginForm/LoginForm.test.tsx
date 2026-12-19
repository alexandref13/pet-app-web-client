import { readFileSync } from 'node:fs';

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
      forgotPasswordTo="/esqueci-senha"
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

  it('deve seguir a ordem de Tab: e-mail, senha, mostrar senha, esqueci minha senha, entrar', async () => {
    renderForm();
    const user = userEvent.setup();

    await user.tab();
    expect(screen.getByLabelText('Senha')).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Mostrar senha' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('link', { name: 'Esqueci minha senha' })).toHaveFocus();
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

  it('deve ter o link "Esqueci minha senha" para o destino recebido', () => {
    renderForm();

    expect(screen.getByRole('link', { name: 'Esqueci minha senha' })).toHaveAttribute('href', '/esqueci-senha');
  });

  describe('CSS (mobile-first)', () => {
    const css = readFileSync('src/modules/auth/presentation/components/LoginForm/LoginForm.module.css', 'utf8');
    const buttonCss = readFileSync('src/shared/components/Button/Button.module.css', 'utf8');

    it('a linha do link nao tem largura fixa nem @media (vale do celular ao desktop)', () => {
      const forgot = css.match(/\.forgot \{([^}]*)\}/)?.[1] ?? '';
      expect(forgot).toMatch(/justify-content: flex-end;/);
      expect(forgot).not.toMatch(/(^|[\s;])(min-|max-)?width:/);
      expect(css).not.toMatch(/@media/);
    });

    it('o link (botao quiet) mantem o alvo de toque de 44 px nas regras base', () => {
      const base = buttonCss.match(/\.button \{([^}]*)\}/)?.[1] ?? '';
      expect(base).toMatch(/min-width: var\(--touch-target\);/);
      expect(base).toMatch(/min-height: var\(--button-height\);/);
    });
  });
});

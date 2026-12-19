import { readFileSync } from 'node:fs';

import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { LoginPromptDialog } from '@/navigation/LoginPromptDialog';
import { LOGIN_PROMPT_COPY, LOGIN_PROMPT_TITLE } from '@/shared/helpers/login-prompt';
import { renderWithProviders } from '@/test/support/render-with-providers';

function renderDialog(onClose = vi.fn()) {
  renderWithProviders(
    <LoginPromptDialog
      isOpen
      reason="booking"
      onClose={onClose}
      loginLink={{ to: '/entrar', state: { from: '/explorar' } }}
      registerLink={{ to: '/criar-conta', state: { from: '/explorar' } }}
    />,
  );
  return onClose;
}

describe('LoginPromptDialog', () => {
  it('e um dialogo nomeado pelo h2 e descrito pela mensagem, com foco inicial em Entrar', () => {
    renderDialog();
    const dialog = screen.getByRole('dialog', { name: LOGIN_PROMPT_TITLE });

    expect(within(dialog).getByRole('heading', { level: 2, name: LOGIN_PROMPT_TITLE })).toBeInTheDocument();
    expect(dialog).toHaveAccessibleDescription(LOGIN_PROMPT_COPY.booking);
    expect(dialog).toHaveClass('sheet');
    expect(within(dialog).getByRole('link', { name: 'Entrar' })).toHaveFocus();
  });

  it('Entrar, Criar conta (links) e Agora nao (botao), nessa ordem', () => {
    renderDialog();
    const dialog = screen.getByRole('dialog');

    const controls = [...dialog.querySelectorAll('a, button')];
    expect(controls.map((control) => control.textContent)).toEqual(['Entrar', 'Criar conta', 'Agora não']);
    expect(within(dialog).getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar');
    expect(within(dialog).getByRole('link', { name: 'Criar conta' })).toHaveAttribute('href', '/criar-conta');
  });

  it('Agora nao fecha', async () => {
    const onClose = renderDialog();

    await userEvent.click(screen.getByRole('button', { name: 'Agora não' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('LoginPromptDialog — CSS por largura', () => {
  const css = readFileSync('src/navigation/LoginPromptDialog.module.css', 'utf8');
  const [phone, tablet] = css.split('@media (min-width: 768px)');

  it('< 768: botoes empilhados na largura toda; ≥ 768 em linha', () => {
    expect(phone).toMatch(/\.actions \{[^}]*flex-direction: column;[^}]*align-items: stretch;/);
    expect(tablet).toMatch(/\.actions \{[^}]*flex-direction: row;/);
  });
});

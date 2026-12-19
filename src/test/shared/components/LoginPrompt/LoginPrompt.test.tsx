import { readFileSync } from 'node:fs';

import { screen } from '@testing-library/react';

import { LoginPrompt } from '@/shared/components/LoginPrompt/LoginPrompt';
import { LOGIN_PROMPT_COPY, LOGIN_PROMPT_TITLE, type LoginPromptReason } from '@/shared/helpers/login-prompt';
import { renderWithProviders } from '@/test/support/render-with-providers';

const links = { loginLink: { to: '/entrar' }, registerLink: { to: '/criar-conta' } };

describe('LoginPrompt', () => {
  it.each(Object.keys(LOGIN_PROMPT_COPY) as LoginPromptReason[])('motivo %s: titulo e mensagem', (reason) => {
    renderWithProviders(<LoginPrompt reason={reason} {...links} />);

    expect(screen.getByRole('heading', { level: 2, name: LOGIN_PROMPT_TITLE })).toBeInTheDocument();
    expect(screen.getByText(LOGIN_PROMPT_COPY[reason])).toBeInTheDocument();
  });

  it('textos do MOB-033 e verifyEmail reusa a conta', () => {
    expect(LOGIN_PROMPT_TITLE).toBe('Entre ou crie uma conta');
    expect(LOGIN_PROMPT_COPY.home).toBe('Entre para agendar serviços e cadastrar seus pets.');
    expect(LOGIN_PROMPT_COPY.agenda).toBe('Entre na sua conta para ver seus agendamentos.');
    expect(LOGIN_PROMPT_COPY.pets).toBe('Entre na sua conta para ver e cadastrar seus pets.');
    expect(LOGIN_PROMPT_COPY.petForm).toBe('Para cadastrar um pet, entre na sua conta ou crie uma.');
    expect(LOGIN_PROMPT_COPY.booking).toBe('Para agendar um serviço, entre na sua conta ou crie uma.');
    expect(LOGIN_PROMPT_COPY.account).toBe('Entre para ver seu perfil e seus endereços.');
    expect(LOGIN_PROMPT_COPY.verifyEmail).toBe(LOGIN_PROMPT_COPY.account);
  });

  it('Entrar (primario) antes de Criar conta (secundario), os dois como links', () => {
    renderWithProviders(<LoginPrompt reason="pets" {...links} />);
    const [login, register] = screen.getAllByRole('link');

    expect(login).toHaveAccessibleName('Entrar');
    expect(login).toHaveAttribute('href', '/entrar');
    expect(login).toHaveClass('primary');
    expect(register).toHaveAccessibleName('Criar conta');
    expect(register).toHaveAttribute('href', '/criar-conta');
    expect(register).toHaveClass('secondary');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('headingLevel 3 dentro de uma secao que ja tem h2', () => {
    renderWithProviders(<LoginPrompt reason="home" compact headingLevel={3} {...links} />);

    expect(screen.getByRole('heading', { level: 3, name: LOGIN_PROMPT_TITLE })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3 }).closest('.compact')).not.toBeNull();
  });

  it('o icone e decorativo', () => {
    const { container } = renderWithProviders(<LoginPrompt reason="home" {...links} />);

    expect(container.querySelector('svg')?.closest('[aria-hidden="true"]')).not.toBeNull();
  });
});

// jsdom não aplica CSS: a mudança por largura é lida do arquivo
describe('LoginPrompt — CSS por largura', () => {
  const css = readFileSync('src/shared/components/LoginPrompt/LoginPrompt.module.css', 'utf8');
  const [phone, tablet] = css.split('@media (min-width: 768px)');

  it('< 768 (320 px): botoes empilhados na largura toda, sem largura fixa', () => {
    expect(phone).toMatch(/\.actions \{[^}]*flex-direction: column;[^}]*align-items: stretch;[^}]*width: 100%;/);
    expect(phone).toMatch(/\.compact \{[^}]*width: 100%;[^}]*min-width: 0;/);
    // Nenhuma largura em px fora dos @media (nada que estoure 320 px)
    expect(css.replace(/@media[^{]*/g, '')).not.toMatch(/\d+px/);
  });

  it('≥ 768: lado a lado e cartao centralizado com largura maxima', () => {
    expect(tablet).toMatch(/\.actions \{[^}]*flex-direction: row;/);
    expect(tablet).toMatch(/\.compact \{[^}]*max-width: var\(--dialog-form-width\);[^}]*margin-inline: auto;/);
  });
});

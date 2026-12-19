import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { meKeys } from '@/data/queries/me-keys';
import { meRepository } from '@/data/repository/me-repository';

import { firstName } from '@/modules/home/controllers/use-home';
import { EMAIL_NOT_VERIFIED_NOTICE, HOME_HEADLINE, HomePage } from '@/modules/home/presentation/pages/HomePage/HomePage';
import { LOGIN_PROMPT_COPY, LOGIN_PROMPT_TITLE } from '@/shared/helpers/login-prompt';
import { SESSION_EXPIRED_NOTICE } from '@/shared/helpers/session-end-messages';
import { initialSessionState, useSessionStore } from '@/store/use-session-store';
import { createTestClient } from '@/test/support/query-client';
import { renderWithProviders } from '@/test/support/render-with-providers';
import { customerUser, seedMe, unverifiedUser } from '@/test/support/session';

describe('HomePage', () => {
  beforeEach(() => {
    useSessionStore.getState().setSession('access-1');
  });

  it('cumprimenta pelo primeiro nome, sem aviso quando o e-mail ja foi confirmado', () => {
    renderWithProviders(<HomePage />);

    const title = screen.getByRole('heading', { level: 1, name: 'Início' });
    expect(title).toHaveClass('visually-hidden');
    expect(screen.getAllByRole('heading')[0]).toBe(title);
    expect(screen.getByText('Olá, Ana!')).toBeInTheDocument();
    expect(screen.getByText(HOME_HEADLINE).tagName).toBe('P');
    expect(screen.queryByText(EMAIL_NOT_VERIFIED_NOTICE)).not.toBeInTheDocument();
  });

  it('com e-mail nao confirmado mostra o aviso e o atalho para confirmar', () => {
    const client = createTestClient();
    seedMe(client, unverifiedUser);
    renderWithProviders(<HomePage />, { client });

    expect(screen.getByRole('alert')).toHaveTextContent(EMAIL_NOT_VERIFIED_NOTICE);
    expect(screen.getByRole('link', { name: 'Confirmar e-mail' })).toHaveAttribute('href', '/confirmar-email');
  });
});

describe('HomePage — carregando e erro (sem /me no cache)', () => {
  beforeEach(() => {
    useSessionStore.getState().setSession('access-1');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function clientWithoutMe() {
    const client = createTestClient();
    client.removeQueries({ queryKey: meKeys.all });
    return client;
  }

  it('mostra o Loading enquanto busca o /me, com a chamada e o h1 no lugar', () => {
    vi.spyOn(meRepository, 'get').mockReturnValue(new Promise(() => undefined));
    renderWithProviders(<HomePage />, { client: clientWithoutMe() });

    expect(meRepository.get).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status')).toHaveTextContent('Carregando');
    expect(screen.getByRole('heading', { level: 1, name: 'Início' })).toBeInTheDocument();
    expect(screen.getByText(HOME_HEADLINE)).toBeInTheDocument();
  });

  it('falha do /me mostra o ErrorState com tentar de novo', async () => {
    vi.spyOn(meRepository, 'get').mockRejectedValueOnce(new Error('falhou')).mockResolvedValueOnce(customerUser);
    renderWithProviders(<HomePage />, { client: clientWithoutMe() });

    const retry = await screen.findByRole('button', { name: 'Tentar novamente' });
    expect(screen.getByRole('alert')).toBeInTheDocument();

    await userEvent.click(retry);

    expect(await screen.findByText('Olá, Ana!')).toBeInTheDocument();
    expect(meRepository.get).toHaveBeenCalledTimes(2);
  });
});

// WC-016: visitante no Início
describe('HomePage — visitante', () => {
  beforeEach(() => {
    useSessionStore.setState({ ...initialSessionState, status: 'unauthenticated' });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sem saudacao nem aviso de e-mail, sem /me, com o convite compacto e links com a origem', () => {
    const get = vi.spyOn(meRepository, 'get');
    const client = createTestClient();
    seedMe(client, unverifiedUser);
    renderWithProviders(<HomePage />, { client });

    expect(screen.getByRole('heading', { level: 1, name: 'Início' })).toBeInTheDocument();
    expect(screen.queryByText(/Olá/)).not.toBeInTheDocument();
    expect(screen.queryByText(EMAIL_NOT_VERIFIED_NOTICE)).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: LOGIN_PROMPT_TITLE })).toBeInTheDocument();
    expect(screen.getByText(LOGIN_PROMPT_COPY.home)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Entrar' })).toHaveAttribute('href', '/entrar');
    expect(screen.getByRole('link', { name: 'Criar conta' })).toHaveAttribute('href', '/criar-conta');
    expect(get).not.toHaveBeenCalled();
  });

  it('sessao expirada: aviso uma vez (o motivo sai da store) e some ao entrar', () => {
    useSessionStore.getState().clearSession('expired');
    renderWithProviders(<HomePage />);

    expect(screen.getByRole('alert')).toHaveTextContent(SESSION_EXPIRED_NOTICE);
    expect(useSessionStore.getState().endReason).toBeNull();

    act(() => useSessionStore.getState().setSession('access-1'));

    expect(screen.queryByText(SESSION_EXPIRED_NOTICE)).not.toBeInTheDocument();
  });

  it('Inicio ja montado recebe o aviso quando a sessao expira', () => {
    renderWithProviders(<HomePage />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    act(() => useSessionStore.getState().clearSession('expired'));

    expect(screen.getByRole('alert')).toHaveTextContent(SESSION_EXPIRED_NOTICE);
  });
});

describe('firstName', () => {
  it.each([
    ['Ana Souza', 'Ana'],
    ['  Bia  ', 'Bia'],
    ['', ''],
  ])('%j → %j', (name, first) => {
    expect(firstName(name)).toBe(first);
  });
});

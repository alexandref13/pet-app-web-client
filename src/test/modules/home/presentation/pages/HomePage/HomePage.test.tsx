import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { meKeys } from '@/data/queries/me-keys';
import { meRepository } from '@/data/repository/me-repository';

import { firstName } from '@/modules/home/controllers/use-home';
import { EMAIL_NOT_VERIFIED_NOTICE, HOME_HEADLINE, HomePage } from '@/modules/home/presentation/pages/HomePage/HomePage';
import { createTestClient } from '@/test/support/query-client';
import { renderWithProviders } from '@/test/support/render-with-providers';
import { customerUser, seedMe, unverifiedUser } from '@/test/support/session';

describe('HomePage', () => {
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

describe('firstName', () => {
  it.each([
    ['Ana Souza', 'Ana'],
    ['  Bia  ', 'Bia'],
    ['', ''],
  ])('%j → %j', (name, first) => {
    expect(firstName(name)).toBe(first);
  });
});

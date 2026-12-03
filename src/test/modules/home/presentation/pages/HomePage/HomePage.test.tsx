import { screen } from '@testing-library/react';

import { firstName } from '@/modules/home/controllers/use-home';
import { EMAIL_NOT_VERIFIED_NOTICE, HomePage } from '@/modules/home/presentation/pages/HomePage/HomePage';
import { createTestClient } from '@/test/support/query-client';
import { renderWithProviders } from '@/test/support/render-with-providers';
import { seedMe, unverifiedUser } from '@/test/support/session';

describe('HomePage', () => {
  it('cumprimenta pelo primeiro nome, sem aviso quando o e-mail ja foi confirmado', () => {
    renderWithProviders(<HomePage />);

    expect(screen.getByRole('heading', { level: 1, name: 'Início' })).toBeInTheDocument();
    expect(screen.getByText('Olá, Ana!')).toBeInTheDocument();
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

describe('firstName', () => {
  it.each([
    ['Ana Souza', 'Ana'],
    ['  Bia  ', 'Bia'],
    ['', ''],
  ])('%j → %j', (name, first) => {
    expect(firstName(name)).toBe(first);
  });
});

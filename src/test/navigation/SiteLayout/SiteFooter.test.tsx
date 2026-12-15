import { screen, within } from '@testing-library/react';

import { SiteFooter } from '@/navigation/SiteLayout/SiteFooter';
import { renderWithProviders } from '@/test/support/render-with-providers';

describe('SiteFooter', () => {
  it('é o contentinfo, com a marca, a frase e o ano atual', () => {
    renderWithProviders(<SiteFooter />);
    const footer = screen.getByRole('contentinfo');

    expect(within(footer).getByText('Pet App')).toBeInTheDocument();
    expect(
      within(footer).getByText('Banho e tosa nos melhores pet shops perto de você, sem ligação e sem fila.'),
    ).toBeInTheDocument();
    expect(within(footer).getByText(`© ${new Date().getFullYear()} Pet App`)).toBeInTheDocument();
  });

  it('o menu "Rodapé" tem só links com rota: Agenda, Pets e Conta', () => {
    renderWithProviders(<SiteFooter />);
    const nav = screen.getByRole('navigation', { name: 'Rodapé' });

    expect(within(nav).getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Agenda', '/agenda'],
      ['Pets', '/pets'],
      ['Conta', '/conta'],
    ]);
    expect(within(nav).getByRole('list', { name: 'Sua conta' })).toBeInTheDocument();
  });
});

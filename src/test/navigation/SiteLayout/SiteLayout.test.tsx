import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';

import { sessionRepository } from '@/data/repository/session-repository';
import { SiteLayout } from '@/navigation/SiteLayout/SiteLayout';
import { installMatchMedia } from '@/test/support/match-media';
import { renderWithProviders } from '@/test/support/render-with-providers';

vi.mock('@/data/repository/session-repository');

function renderLayout(route = '/agenda') {
  return renderWithProviders(
    <Routes>
      <Route element={<SiteLayout />}>
        <Route path="/" element={<h1>Início</h1>} />
        <Route path="/agenda" element={<h1>Agenda</h1>} />
      </Route>
    </Routes>,
    { route },
  );
}

describe('SiteLayout', () => {
  it('tem link de pular, marca, os dois menus com as 5 abas do mobile e o conteudo em <main>', () => {
    renderLayout();

    expect(screen.getByRole('link', { name: 'Pular para o conteúdo' })).toHaveAttribute('href', '#main-content');
    expect(screen.getByRole('link', { name: 'Pet App' })).toHaveAttribute('href', '/');
    for (const name of ['Menu principal', 'Abas']) {
      const nav = screen.getByRole('navigation', { name });
      expect(within(nav).getAllByRole('link').map((link) => link.textContent)).toEqual([
        'Início',
        'Explorar',
        'Agenda',
        'Pets',
        'Conta',
      ]);
    }
    expect(within(screen.getByRole('main')).getByRole('heading', { name: 'Agenda' })).toBeInTheDocument();
  });

  it('marca a aba da rota atual (Inicio so na propria rota)', () => {
    renderLayout('/agenda');
    const tabs = screen.getByRole('navigation', { name: 'Abas' });

    expect(within(tabs).getByRole('link', { name: 'Agenda' })).toHaveAttribute('aria-current', 'page');
    expect(within(tabs).getByRole('link', { name: 'Início' })).not.toHaveAttribute('aria-current');
  });

  it('sair pede confirmacao e encerra a sessao', async () => {
    vi.mocked(sessionRepository.signOut).mockResolvedValue();
    renderLayout();
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Sair' }));
    const dialog = await screen.findByRole('dialog', { name: 'Sair da sua conta?' });
    expect(sessionRepository.signOut).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole('button', { name: 'Sair' }));

    await waitFor(() => expect(sessionRepository.signOut).toHaveBeenCalledWith(null));
  });

  it('no celular (< 768) Tema e Sair ficam so com o icone, com o nome acessivel', () => {
    const media = installMatchMedia({ width: 375 });
    renderLayout();

    const header = screen.getByRole('banner');
    expect(within(header).getByText('Sair')).toHaveClass('visually-hidden');
    expect(within(header).getByRole('button', { name: 'Sair' })).toBeInTheDocument();
    expect(within(header).getByRole('button', { name: /Tema/ }).querySelector('.visually-hidden')).not.toBeNull();
    media.restore();
  });

  it('a partir de 768 os textos aparecem', () => {
    const media = installMatchMedia({ width: 768 });
    renderLayout();

    expect(within(screen.getByRole('banner')).getByText('Sair')).not.toHaveClass('visually-hidden');
    media.restore();
  });
});

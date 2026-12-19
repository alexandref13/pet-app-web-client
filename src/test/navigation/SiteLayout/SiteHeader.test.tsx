import { readFileSync } from 'node:fs';

import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';

import { SiteLayout } from '@/navigation/SiteLayout/SiteLayout';
import { useSessionStore } from '@/store/use-session-store';
import { LocationProbe } from '@/test/support/location-probe';
import { renderWithProviders } from '@/test/support/render-with-providers';

vi.mock('@/data/repository/session-repository');

function renderAt(route: string) {
  return renderWithProviders(
    <Routes>
      <Route element={<SiteLayout />}>
        <Route path="/" element={<h1>Início</h1>} />
        <Route path="/agenda" element={<h1>Agenda</h1>} />
        <Route path="/explorar" element={<h1>Explorar</h1>} />
      </Route>
    </Routes>,
    { route },
  ).container;
}

function renderWithProbe(route: string) {
  renderWithProviders(
    <>
      <Routes>
        <Route element={<SiteLayout />}>
          <Route path="/agenda" element={<h1>Agenda</h1>} />
          <Route path="/explorar" element={<h1>Explorar</h1>} />
        </Route>
      </Routes>
      <LocationProbe />
    </>,
    { route },
  );
}

const headerSearch = () => within(screen.getByRole('banner')).getByRole('search', { name: 'Buscar pet shop' });

describe('SiteHeader — busca', () => {
  beforeEach(() => {
    useSessionStore.getState().setSession('access-1');
  });

  it('Enter com um termo abre Explorar com a busca (aparada) na URL', async () => {
    renderWithProbe('/agenda');
    const user = userEvent.setup();

    await user.type(within(headerSearch()).getByRole('searchbox'), '  pet shop amigo {Enter}');

    expect(await screen.findByRole('heading', { level: 1, name: 'Explorar' })).toBeInTheDocument();
    expect(screen.getByTestId('pathname')).toHaveTextContent('/explorar');
    expect(screen.getByTestId('search')).toHaveTextContent('?busca=pet+shop+amigo');
  });

  it('o botão "Buscar" envia também; vazio abre Explorar sem busca', async () => {
    renderWithProbe('/agenda');
    const user = userEvent.setup();

    await user.type(within(headerSearch()).getByRole('searchbox'), '   ');
    await user.click(within(headerSearch()).getByRole('button', { name: 'Buscar' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Explorar' })).toBeInTheDocument();
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/explorar$/);
    expect(screen.getByTestId('search')).toBeEmptyDOMElement();
  });

  it.each(['/explorar', '/'])('em %s a busca do cabeçalho não é renderizada (um só campo na tela)', (route) => {
    renderAt(route);

    expect(within(screen.getByRole('banner')).queryByRole('search')).not.toBeInTheDocument();
    expect(within(screen.getByRole('banner')).queryByRole('searchbox')).not.toBeInTheDocument();
  });

  it('nas outras páginas a busca existe (o CSS a mostra só ≥ 1024)', () => {
    renderAt('/agenda');

    expect(headerSearch()).toHaveClass('inHeader');
    expect(within(headerSearch()).getByRole('searchbox')).toHaveAttribute('maxlength', '120');
  });

  it('CSS: sem a busca no meio, a conta volta a se empurrar para a direita ≥ 1024', () => {
    const nav = readFileSync('src/navigation/SiteLayout/SiteNav.module.css', 'utf8');
    const after1024 = nav.slice(nav.indexOf('@media (min-width: 1024px)'));

    expect(after1024).toMatch(/\.links \+ \.accountList \{\s*margin-inline-start: auto;/);
  });
});

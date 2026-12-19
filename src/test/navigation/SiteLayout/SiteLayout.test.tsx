import { readFileSync } from 'node:fs';

import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';

import { sessionRepository } from '@/data/repository/session-repository';
import { SiteLayout } from '@/navigation/SiteLayout/SiteLayout';
import { initialSessionState, useSessionStore } from '@/store/use-session-store';
import { LocationProbe } from '@/test/support/location-probe';
import { renderWithProviders } from '@/test/support/render-with-providers';

vi.mock('@/data/repository/session-repository');

const TAB_LABELS = ['Início', 'Explorar', 'Agenda', 'Pets', 'Conta'];

function renderLayout(route = '/agenda') {
  return renderWithProviders(
    <Routes>
      <Route element={<SiteLayout />}>
        <Route path="/" element={<h1>Início</h1>} />
        <Route path="/agenda" element={<h1>Agenda</h1>} />
        <Route path="/conta" element={<h1>Conta</h1>} />
        <Route path="/lojas/:storeId/agendar" element={<h1>Agendar</h1>} />
      </Route>
      <Route path="/entrar" element={<LocationProbe />} />
    </Routes>,
    { route },
  );
}

function navLinkNames(name: string): string[] {
  const nav = screen.getByRole('navigation', { name });
  return within(nav)
    .getAllByRole('listitem')
    .map((item) => within(item).getByRole('link').textContent ?? '');
}

describe('SiteLayout', () => {
  beforeEach(() => {
    useSessionStore.getState().setSession('access-1');
  });

  it('tem os marcos da página: banner, os dois menus, main e rodapé (contentinfo)', () => {
    renderLayout();

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Menu principal' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Abas' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content');
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    expect(within(screen.getByRole('main')).getByRole('heading', { name: 'Agenda' })).toBeInTheDocument();
  });

  it('os dois menus têm as 5 abas do mobile, na mesma ordem', () => {
    renderLayout();

    expect(navLinkNames('Menu principal')).toEqual(TAB_LABELS);
    expect(navLinkNames('Abas')).toEqual(TAB_LABELS);
  });

  it('a marca no cabeçalho leva ao Início', () => {
    renderLayout();

    expect(within(screen.getByRole('banner')).getByRole('link', { name: 'Pet App' })).toHaveAttribute('href', '/');
  });

  it('a busca do cabeçalho (≥ 1024) é um formulário de busca rotulado, com o ícone decorativo', () => {
    renderLayout('/agenda');
    const search = within(screen.getByRole('banner')).getByRole('search', { name: 'Buscar pet shop' });

    expect(within(search).getByRole('searchbox', { name: 'Buscar pet shop' })).toBeInTheDocument();
    expect(within(search).getByRole('button', { name: 'Buscar' }).querySelector('svg')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
  });

  it.each(['Menu principal', 'Abas'])('marca a rota atual em "%s" (Início só na própria rota)', (name) => {
    renderLayout('/agenda');
    const nav = screen.getByRole('navigation', { name });

    expect(within(nav).getByRole('link', { name: 'Agenda' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('link', { name: 'Início' })).not.toHaveAttribute('aria-current');
  });

  it.each(['Menu principal', 'Abas'])('em "/" só o Início fica marcado em "%s"', (name) => {
    renderLayout('/');
    const nav = screen.getByRole('navigation', { name });

    expect(within(nav).getByRole('link', { name: 'Início' })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getAllByRole('link').filter((link) => link.hasAttribute('aria-current'))).toHaveLength(1);
  });

  it('a pílula da Conta no cabeçalho tem o nome "Conta" e fica marcada na rota da conta', () => {
    renderLayout('/conta');
    const account = within(screen.getByRole('navigation', { name: 'Menu principal' })).getByRole('link', { name: 'Conta' });

    expect(account).toHaveAttribute('href', '/conta');
    expect(account).toHaveAttribute('aria-current', 'page');
    // < 1024 o texto fica só para leitor de tela (a classe some ≥ 1024 no CSS)
    expect(within(account).getByText('Conta')).toHaveClass('accountLabel');
  });

  it.each(['Menu principal', 'Abas'])('os ícones de "%s" são decorativos', (name) => {
    renderLayout();
    const icons = screen.getByRole('navigation', { name }).querySelectorAll('svg');

    expect(icons.length).toBeGreaterThan(0);
    for (const icon of icons) {
      expect(icon.closest('[aria-hidden="true"]')).not.toBeNull();
    }
  });

  it('o primeiro Tab vai para "Pular para o conteúdo", que aponta para o main', async () => {
    renderLayout();
    const user = userEvent.setup();

    await user.tab();

    const skip = screen.getByRole('link', { name: 'Pular para o conteúdo' });
    expect(skip).toHaveFocus();
    expect(skip).toHaveAttribute('href', '#main-content');
    expect(screen.getByRole('main')).toHaveAttribute('tabindex', '-1');
  });

  it('a ordem do DOM é a da tela: cabeçalho → main → rodapé → barra de abas', () => {
    renderLayout();
    const order = [
      screen.getByRole('banner'),
      screen.getByRole('main'),
      screen.getByRole('contentinfo'),
      screen.getByRole('navigation', { name: 'Abas' }),
    ];

    for (let index = 1; index < order.length; index += 1) {
      expect(order[index - 1].compareDocumentPosition(order[index]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  it('não há controle de tema em lugar nenhum (WC-014)', () => {
    renderLayout();

    expect(screen.queryByRole('button', { name: /tema/i })).not.toBeInTheDocument();
  });

  it('Sair tem nome acessível (texto só para leitor de tela < 1024), pede confirmação e encerra a sessão', async () => {
    vi.mocked(sessionRepository.signOut).mockResolvedValue();
    renderLayout();
    const user = userEvent.setup();
    const signOut = within(screen.getByRole('banner')).getByRole('button', { name: 'Sair' });

    expect(within(signOut).getByText('Sair')).toHaveClass('signOutLabel');
    await user.click(signOut);
    const dialog = await screen.findByRole('dialog', { name: 'Sair da sua conta?' });
    expect(sessionRepository.signOut).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole('button', { name: 'Sair' }));

    await waitFor(() => expect(sessionRepository.signOut).toHaveBeenCalledWith(null));
  });
});

// WC-016: visitante vê "Entrar" no lugar de Sair; as 5 abas continuam
describe('SiteLayout — visitante', () => {
  beforeEach(() => {
    useSessionStore.setState({ ...initialSessionState, status: 'unauthenticated' });
  });

  it('mostra Entrar (com texto visível) e não mostra Sair; as 5 abas continuam', () => {
    renderLayout('/agenda');
    const banner = screen.getByRole('banner');

    const signIn = within(banner).getByRole('link', { name: 'Entrar' });
    expect(signIn).toHaveAttribute('href', '/entrar');
    expect(signIn).not.toHaveClass('signOutLabel');
    expect(signIn.querySelector('.signOutLabel')).toBeNull();
    expect(within(banner).queryByRole('button', { name: 'Sair' })).not.toBeInTheDocument();
    expect(navLinkNames('Abas')).toEqual(TAB_LABELS);
  });

  it('Entrar leva a página atual (caminho + busca) como origem', async () => {
    renderLayout('/conta?aba=enderecos');

    await userEvent.click(within(screen.getByRole('banner')).getByRole('link', { name: 'Entrar' }));

    expect(screen.getByTestId('pathname')).toHaveTextContent('/entrar');
    expect(JSON.parse(screen.getByTestId('location-state').textContent ?? '')).toEqual({ from: '/conta?aba=enderecos' });
  });

  it('ao sair, o foco vai para o Entrar que toma o lugar do Sair (nunca para o body)', async () => {
    useSessionStore.getState().setSession('access-1');
    vi.mocked(sessionRepository.signOut).mockImplementation(async () => {
      useSessionStore.getState().clearSession();
    });
    renderLayout();
    const user = userEvent.setup();

    await user.click(within(screen.getByRole('banner')).getByRole('button', { name: 'Sair' }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Sair' }));

    const signIn = await within(screen.getByRole('banner')).findByRole('link', { name: 'Entrar' });
    await waitFor(() => expect(signIn).toHaveFocus());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('sair e entrar de novo em outra aba não reabre a confirmação de Sair', async () => {
    useSessionStore.getState().setSession('access-1');
    vi.mocked(sessionRepository.signOut).mockImplementation(async () => {
      useSessionStore.getState().clearSession();
    });
    renderLayout('/');
    const user = userEvent.setup();
    await user.click(within(screen.getByRole('banner')).getByRole('button', { name: 'Sair' }));
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Sair' }));
    await within(screen.getByRole('banner')).findByRole('link', { name: 'Entrar' });

    act(() => useSessionStore.getState().setSession('access-2'));

    expect(within(screen.getByRole('banner')).getByRole('button', { name: 'Sair' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

// jsdom não aplica CSS: as regras de visibilidade por largura (AC) são lidas dos arquivos
describe('SiteLayout — regras de CSS por largura', () => {
  const read = (name: string) => readFileSync(`src/navigation/SiteLayout/${name}`, 'utf8');
  const afterMedia = (css: string, width: number) => css.slice(css.indexOf(`@media (min-width: ${width}px)`));

  it('< 768 a barra de abas fica presa embaixo acima da área segura e ocupa a própria altura no fluxo', () => {
    const nav = read('SiteNav.module.css');
    const layout = read('SiteLayout.module.css');

    // Sticky (não fixed): se a barra crescer com o texto, o fim do conteúdo continua alcançável (WCAG 1.4.4/1.4.10)
    expect(nav).toMatch(/\.tabs \{[^}]*position: sticky;[^}]*bottom: 0;[^}]*padding-bottom: env\(safe-area-inset-bottom\);/);
    expect(nav).not.toMatch(/position: fixed/);
    // Nenhuma altura fixa reservada no layout para a barra
    expect(layout).not.toMatch(/padding-bottom/);
    expect(layout).not.toMatch(/--tabbar-height/);
    expect(nav).toMatch(/\.header \{\s*display: none;/);
  });

  it('a barra de abas é o último filho do layout (sticky no pé só funciona no fim do fluxo)', () => {
    renderLayout();

    const tabBar = screen.getByRole('navigation', { name: 'Abas' });
    expect(tabBar.parentElement?.lastElementChild).toBe(tabBar);
  });

  it('≥ 768 a barra de abas some, o menu do cabeçalho e o rodapé aparecem', () => {
    expect(afterMedia(read('SiteNav.module.css'), 768)).toMatch(/\.tabs \{\s*display: none;/);
    expect(afterMedia(read('SiteNav.module.css'), 768)).toMatch(/\.header \{\s*display: flex;/);
    expect(read('SiteFooter.module.css')).toMatch(/\.footer \{\s*display: none;/);
    expect(afterMedia(read('SiteFooter.module.css'), 768)).toMatch(/\.footer \{\s*display: block;/);
  });

  it('≥ 1024 a busca aparece e os textos de Conta e Sair deixam de ser só para leitor de tela', () => {
    const header = read('SiteHeader.module.css');
    const nav = read('SiteNav.module.css');
    const search = readFileSync('src/navigation/ExploreSearchForm/ExploreSearchForm.module.css', 'utf8');

    expect(search).toMatch(/\.inHeader \{\s*display: none;/);
    expect(afterMedia(search, 1024)).toMatch(/\.inHeader \{\s*display: flex;/);
    expect(header).toMatch(/\.signOutLabel \{\s*position: absolute;/);
    expect(afterMedia(header, 1024)).toMatch(/\.signOutLabel \{\s*position: static;/);
    expect(nav).toMatch(/\.accountLabel \{\s*position: absolute;/);
    expect(afterMedia(nav, 1024)).toMatch(/\.accountLabel \{\s*position: static;/);
  });

  it('o cabeçalho é sticky e cresce com o texto (min-height, não height)', () => {
    const header = read('SiteHeader.module.css');

    expect(header).toMatch(/\.header \{\s*position: sticky;/);
    expect(header).toMatch(/\.inner \{[^}]*min-height: var\(--header-height\);/);
  });

  it('alvos de 44 px: abas, pílula da conta e Sair (Button com min-width de toque)', () => {
    expect(read('SiteNav.module.css')).toMatch(/\.tab \{[^}]*min-width: var\(--touch-target\);[^}]*min-height: var\(--tabbar-height\);/);
    expect(read('SiteNav.module.css')).toMatch(/\.account \{[^}]*min-height: var\(--touch-target\);/);
    expect(readFileSync('src/shared/components/Button/Button.module.css', 'utf8')).toMatch(
      /\.button \{[^}]*min-width: var\(--touch-target\);[^}]*min-height: var\(--button-height\);/,
    );
  });

  it('Entrar e Sair ficam no mesmo lugar: sem encolher, empurrados para a direita < 768', () => {
    const header = read('SiteHeader.module.css');

    expect(header).toMatch(/\.sessionAction \{[^}]*flex-shrink: 0;[^}]*margin-inline-start: auto;/);
    expect(afterMedia(header, 768)).toMatch(/\.sessionAction \{\s*margin-inline-start: 0;/);
  });

  describe('agendamento (WC-005): fluxo focado', () => {
    const BOOKING = '/lojas/5e110000-0000-4000-8000-000000000001/agendar?servico=c4a10000-0000-4000-8000-000000000001';
    const layoutRoot = () => screen.getByRole('main').parentElement;

    it('com sessao, a rota de agendamento liga a classe focused; outras rotas nao', () => {
      const { unmount } = renderLayout(BOOKING);
      expect(layoutRoot()).toHaveClass('focused');
      unmount();

      renderLayout('/agenda');
      expect(layoutRoot()).not.toHaveClass('focused');
    });

    it('visitante (convite de login no lugar) mantem cabecalho e abas', () => {
      useSessionStore.getState().clearSession();
      renderLayout(BOOKING);

      expect(layoutRoot()).not.toHaveClass('focused');
    });

    it('CSS: < 768 sem cabecalho e sem abas; a partir de 768 o cabecalho volta', () => {
      const css = read('SiteLayout.module.css');
      const [base, md] = css.split('@media (min-width: 768px)');

      expect(base).toMatch(/\.focused > header,\s*\.focused > nav \{\s*display: none;/);
      expect(md).toMatch(/\.focused > header \{\s*display: block;/);
    });
  });
});

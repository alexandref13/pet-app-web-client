import { readFileSync } from 'node:fs';

import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useLocation } from 'react-router';

import { SegmentedNav } from '@/shared/components/SegmentedNav/SegmentedNav';
import { LocationProbe } from '@/test/support/location-probe';
import { renderWithProviders } from '@/test/support/render-with-providers';

// Host de exemplo: a opção atual vem da URL, como na Agenda
function Host() {
  const location = useLocation();
  const isPast = new URLSearchParams(location.search).get('aba') === 'anteriores';
  return (
    <SegmentedNav
      label="Agendamentos"
      items={[
        { label: 'Próximos', to: '/agenda', isCurrent: !isPast },
        { label: 'Anteriores', to: '/agenda?aba=anteriores', isCurrent: isPast },
      ]}
    />
  );
}

function renderNav(route = '/agenda') {
  renderWithProviders(
    <>
      <Routes>
        <Route path="/agenda" element={<Host />} />
      </Routes>
      <LocationProbe />
    </>,
    { route },
  );
}

describe('SegmentedNav', () => {
  it('nav nomeado com uma lista de links; so o atual tem aria-current="page" (e o visto decorativo)', () => {
    renderNav();
    const nav = screen.getByRole('navigation', { name: 'Agendamentos' });
    const links = within(nav).getAllByRole('link');

    expect(within(nav).getByRole('list')).toBeInTheDocument();
    expect(links.map((link) => [link.textContent, link.getAttribute('href'), link.getAttribute('aria-current')])).toEqual([
      ['Próximos', '/agenda', 'page'],
      ['Anteriores', '/agenda?aba=anteriores', null],
    ]);
    expect(links[0].querySelector('[aria-hidden="true"] svg')).not.toBeNull();
    expect(links[1].querySelector('svg')).toBeNull();
  });

  it('seguir um link empilha uma entrada (Voltar volta a outra opcao) e o foco fica no link', async () => {
    renderNav();
    const user = userEvent.setup();

    await user.click(screen.getByRole('link', { name: 'Anteriores' }));

    expect(screen.getByTestId('search')).toHaveTextContent('?aba=anteriores');
    expect(screen.getByRole('link', { name: 'Anteriores' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Anteriores' })).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Voltar (teste)' }));
    expect(screen.getByTestId('search')).toBeEmptyDOMElement();
    expect(screen.getByRole('link', { name: 'Próximos' })).toHaveAttribute('aria-current', 'page');
  });

  it('CSS: pilulas quebram linha e cada link tem alvo de 44 px', () => {
    const css = readFileSync('src/shared/components/SegmentedNav/SegmentedNav.module.css', 'utf8');

    expect(css).toMatch(/\.list \{[^}]*flex-wrap: wrap;/);
    expect(css).toMatch(/\.link \{[^}]*min-width: var\(--touch-target\);[^}]*min-height: var\(--touch-target\);/);
  });
});

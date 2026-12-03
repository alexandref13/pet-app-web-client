import { render, screen } from '@testing-library/react';

import { Page } from '@/shared/components/Page/Page';

describe('Page', () => {
  it('deve renderizar o titulo como h1 e atualizar o titulo da aba', () => {
    render(
      <Page title="Pets" actions={<button type="button">Novo pet</button>}>
        <p>conteúdo</p>
      </Page>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Pets' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Pets' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Novo pet' })).toBeInTheDocument();
    expect(document.title).toBe('Pets · Pet App');
  });
});

describe('Page titleRef', () => {
  it('deve tornar o h1 focavel por codigo (tabIndex -1) quando recebe titleRef', () => {
    render(
      <Page title="Produtos" titleRef={{ current: null }}>
        <p>x</p>
      </Page>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Produtos' })).toHaveAttribute('tabindex', '-1');
  });

  it('nao deve mexer no tabIndex sem titleRef', () => {
    render(
      <Page title="Produtos">
        <p>x</p>
      </Page>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Produtos' })).not.toHaveAttribute('tabindex');
  });
});

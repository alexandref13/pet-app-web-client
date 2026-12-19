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

describe('Page — WC-014', () => {
  it('titleVisuallyHidden: o h1 continua o primeiro título (só para leitor de tela)', () => {
    render(
      <Page title="Início" titleVisuallyHidden>
        <h2>Seção</h2>
      </Page>,
    );

    const headings = screen.getAllByRole('heading');
    expect(headings[0]).toHaveTextContent('Início');
    expect(headings[0].tagName).toBe('H1');
    expect(headings[0]).toHaveClass('visually-hidden');
    expect(screen.getByRole('region', { name: 'Início' })).toBeInTheDocument();
  });

  it('hero fica entre o título e o conteúdo', () => {
    render(
      <Page title="Início" hero={<p>destaque</p>}>
        <p>conteúdo</p>
      </Page>,
    );

    const title = screen.getByRole('heading', { level: 1 });
    const hero = screen.getByText('destaque');
    const content = screen.getByText('conteúdo');
    expect(title.compareDocumentPosition(hero) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(hero.compareDocumentPosition(content) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(title).not.toHaveClass('visually-hidden');
  });

  it('breadcrumb vem antes do h1, dentro do cabecalho; sem ele nada a mais e renderizado', () => {
    const { rerender, container } = render(
      <Page title="Banho · Thor" breadcrumb={<nav aria-label="Trilha">trilha</nav>}>
        <p>x</p>
      </Page>,
    );
    const trail = screen.getByRole('navigation', { name: 'Trilha' });
    const title = screen.getByRole('heading', { level: 1, name: 'Banho · Thor' });

    expect(container.querySelector('header')).toContainElement(trail);
    expect(trail.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    rerender(
      <Page title="Banho · Thor">
        <p>x</p>
      </Page>,
    );
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    expect(container.querySelector('header')?.firstElementChild).toBe(screen.getByRole('heading', { level: 1 }));
  });

  it('actionsPlacement="start": ações logo depois do título; padrão no fim da linha', () => {
    const { container, rerender } = render(
      <Page title="Banho · Thor" actions={<p>Agendado</p>} actionsPlacement="start">
        <p>x</p>
      </Page>,
    );
    const header = container.querySelector('header') as HTMLElement;

    expect(header).toHaveClass('header', 'headerStart');
    rerender(
      <Page title="Banho · Thor" actions={<p>Agendado</p>}>
        <p>x</p>
      </Page>,
    );
    expect(header).toHaveClass('header');
    expect(header).not.toHaveClass('headerStart');
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';

import { EmptyState } from '@/shared/components/EmptyState/EmptyState';

describe('EmptyState', () => {
  it('deve mostrar titulo, descricao e acao', async () => {
    const onAction = vi.fn();
    render(<EmptyState title="Nenhum pet" description="Cadastre o primeiro." actionLabel="Cadastrar pet" onAction={onAction} />);

    expect(screen.getByRole('heading', { name: 'Nenhum pet' })).toBeInTheDocument();
    expect(screen.getByText('Cadastre o primeiro.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cadastrar pet' }));

    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('deve mostrar a acao livre no lugar do botao', () => {
    render(
      <EmptyState
        title="Nenhum produto"
        actionLabel="Ignorado"
        onAction={vi.fn()}
        action={<a href="/produtos/novo">Cadastrar produto</a>}
      />,
    );

    expect(screen.getByRole('link', { name: 'Cadastrar produto' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ignorado' })).not.toBeInTheDocument();
  });

  it('deve usar h2 por padrao e o nivel pedido quando a pagina ja tem um h2 acima', () => {
    const { rerender } = render(<EmptyState title="Vazio" />);
    expect(screen.getByRole('heading', { level: 2, name: 'Vazio' })).toBeInTheDocument();

    rerender(<EmptyState title="Vazio" headingLevel={3} />);
    expect(screen.getByRole('heading', { level: 3, name: 'Vazio' })).toBeInTheDocument();

    rerender(<EmptyState title="Vazio" headingLevel={4} />);
    expect(screen.getByRole('heading', { level: 4, name: 'Vazio' })).toBeInTheDocument();
  });

  it('titleRef torna o titulo um alvo de foco (tabIndex -1) e entrega o elemento', () => {
    const ref = createRef<HTMLHeadingElement>();
    render(<EmptyState title="Vazio" headingLevel={3} titleRef={ref} />);

    const heading = screen.getByRole('heading', { level: 3, name: 'Vazio' });
    expect(ref.current).toBe(heading);
    expect(heading).toHaveAttribute('tabindex', '-1');
  });

  it('sem titleRef o titulo nao e focavel por script', () => {
    render(<EmptyState title="Vazio" />);

    expect(screen.getByRole('heading', { name: 'Vazio' })).not.toHaveAttribute('tabindex');
  });

  it('WC-014: o ícone é decorativo (aria-hidden) e não muda o título', () => {
    render(<EmptyState title="Em breve" icon={<svg data-testid="icone" />} />);

    expect(screen.getByTestId('icone').parentElement).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('heading', { level: 2 })).toHaveAccessibleName('Em breve');
  });

  it('sem ícone não há o círculo decorativo', () => {
    const { container } = render(<EmptyState title="Em breve" />);

    expect(container.querySelector('[aria-hidden="true"]')).toBeNull();
  });
});

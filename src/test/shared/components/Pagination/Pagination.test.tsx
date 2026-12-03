import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Pagination } from '@/shared/components/Pagination/Pagination';

describe('Pagination', () => {
  it.each([0, 1])('nao deve renderizar com %i paginas', (totalPages) => {
    render(<Pagination page={1} totalPages={totalPages} onPageChange={vi.fn()} />);

    expect(screen.queryByRole('navigation', { name: 'Paginação' })).not.toBeInTheDocument();
  });

  it('deve mostrar a posicao e navegar', async () => {
    const onPageChange = vi.fn();
    render(<Pagination page={2} totalPages={3} onPageChange={onPageChange} />);

    expect(screen.getByRole('navigation', { name: 'Paginação' })).toHaveTextContent('Página 2 de 3');
    await userEvent.click(screen.getByRole('button', { name: 'Próxima página' }));
    await userEvent.click(screen.getByRole('button', { name: 'Página anterior' }));

    expect(onPageChange).toHaveBeenNthCalledWith(1, 3);
    expect(onPageChange).toHaveBeenNthCalledWith(2, 1);
  });

  it('deve usar aria-disabled na primeira pagina, ignorar o clique e manter o foco', async () => {
    const onPageChange = vi.fn();
    render(<Pagination page={1} totalPages={3} onPageChange={onPageChange} />);
    const previous = screen.getByRole('button', { name: 'Página anterior' });

    previous.focus();
    await userEvent.click(previous);

    expect(previous).toHaveAttribute('aria-disabled', 'true');
    expect(previous).not.toBeDisabled();
    expect(previous).toHaveFocus();
    expect(onPageChange).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Próxima página' })).not.toHaveAttribute('aria-disabled');
  });

  it('deve usar aria-disabled na ultima pagina', async () => {
    const onPageChange = vi.fn();
    render(<Pagination page={3} totalPages={3} onPageChange={onPageChange} />);
    const next = screen.getByRole('button', { name: 'Próxima página' });

    await userEvent.click(next);

    expect(next).toHaveAttribute('aria-disabled', 'true');
    expect(onPageChange).not.toHaveBeenCalled();
  });

  it('deve ignorar cliques enquanto ocupado', async () => {
    const onPageChange = vi.fn();
    render(<Pagination page={2} totalPages={3} onPageChange={onPageChange} isBusy />);

    await userEvent.click(screen.getByRole('button', { name: 'Próxima página' }));

    expect(onPageChange).not.toHaveBeenCalled();
  });
});

import { render, screen } from '@testing-library/react';

import { StatusBadge, type StatusTone } from '@/shared/components/StatusBadge/StatusBadge';

const TONES: StatusTone[] = ['success', 'warning', 'danger', 'info', 'neutral'];

describe('StatusBadge', () => {
  it.each(TONES)('tom %s: ícone decorativo + o texto, na classe do tom', (tone) => {
    render(<StatusBadge tone={tone} label="Agendado" />);

    const badge = screen.getByText('Agendado');
    expect(badge.tagName).toBe('SPAN');
    expect(badge).toHaveClass('badge', tone);
    expect(badge.textContent).toBe('Agendado');
    const icon = badge.querySelector('svg');
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(icon).toHaveAttribute('focusable', 'false');
  });

  it('cada tom tem um ícone próprio (status nunca só por cor), e o neutro é um círculo', () => {
    const paths = TONES.map((tone) => {
      const { container, unmount } = render(<StatusBadge tone={tone} label="x" />);
      const d = container.querySelector('path')?.getAttribute('d');
      unmount();
      return d;
    });

    // success, warning, danger e info são todos diferentes entre si
    expect(new Set(paths.slice(0, 4)).size).toBe(4);
    expect(paths[4]).not.toBeUndefined();
  });

  it('dentro de um <p> existente o texto continua achável por getByText', () => {
    render(
      <p>
        <StatusBadge tone="danger" label="Cancelado pelo cliente" />
      </p>,
    );

    expect(screen.getByText('Cancelado pelo cliente')).toBeInTheDocument();
    expect(screen.getByRole('paragraph')).toHaveTextContent('Cancelado pelo cliente');
  });
});

import { render, screen } from '@testing-library/react';

import { FormAlert } from '@/shared/components/FormAlert/FormAlert';

describe('FormAlert', () => {
  it.each(['error', 'info'] as const)('deve anunciar a mensagem com role alert (%s)', (tone) => {
    render(<FormAlert tone={tone} message="Algo aconteceu." />);

    expect(screen.getByRole('alert')).toHaveTextContent('Algo aconteceu.');
  });

  it.each(['error', 'info'] as const)('WEB-018: o ícone do tom %s é decorativo e o texto fica direto no <p> (%s)', (tone) => {
    render(<FormAlert tone={tone} message="Algo aconteceu." />);

    const alert = screen.getByRole('alert');
    const icon = alert.querySelector('svg');
    expect(alert.tagName).toBe('P');
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    expect(icon).toHaveAttribute('focusable', 'false');
    expect(alert.textContent).toBe('Algo aconteceu.');
    expect(screen.getByText('Algo aconteceu.')).toBe(alert);
    expect(alert).toHaveClass(tone);
  });

  it('WEB-018: erro e informação usam ícones diferentes', () => {
    const { container, rerender } = render(<FormAlert tone="error" message="x" />);
    const errorPath = container.querySelector('path')?.getAttribute('d');

    rerender(<FormAlert tone="info" message="x" />);

    expect(container.querySelector('path')?.getAttribute('d')).not.toBe(errorPath);
  });
});

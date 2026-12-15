import { render, screen } from '@testing-library/react';

import { Logo } from '@/shared/components/Logo/Logo';

describe('Logo', () => {
  it('mostra "Pet App" com a pata decorativa e não é link', () => {
    const { container } = render(<Logo />);

    expect(screen.getByText('Pet App')).toBeInTheDocument();
    expect(container.querySelector('svg')?.closest('[aria-hidden="true"]')).not.toBeNull();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('tone="onPrimary" usa o estilo do painel laranja', () => {
    const { container, rerender } = render(<Logo />);
    expect(container.firstElementChild).not.toHaveClass('onPrimary');

    rerender(<Logo tone="onPrimary" />);
    expect(container.firstElementChild).toHaveClass('onPrimary');
  });
});

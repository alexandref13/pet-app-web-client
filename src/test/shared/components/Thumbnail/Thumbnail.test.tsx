import { fireEvent, render, screen } from '@testing-library/react';

import { Thumbnail } from '@/shared/components/Thumbnail/Thumbnail';

describe('Thumbnail', () => {
  it('deve mostrar a imagem decorativa de 48 px', () => {
    const { container } = render(<Thumbnail url="http://x/a.png" />);

    const image = container.querySelector('img');
    expect(image).toHaveAttribute('src', 'http://x/a.png');
    expect(image).toHaveAttribute('alt', '');
    expect(image).toHaveAttribute('width', '48');
    expect(image).toHaveAttribute('height', '48');
    expect(image).toHaveAttribute('loading', 'lazy');
    expect(image).toHaveAttribute('decoding', 'async');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('deve mostrar a caixa neutra sem URL', () => {
    const { container } = render(<Thumbnail url={null} />);

    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByTestId('thumbnail-placeholder')).toHaveAttribute('aria-hidden', 'true');
  });

  it('deve trocar pela caixa neutra quando a imagem falha', () => {
    const { container } = render(<Thumbnail url="http://x/quebrada.png" />);

    fireEvent.error(container.querySelector('img') as HTMLImageElement);

    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByTestId('thumbnail-placeholder')).toBeInTheDocument();
  });
});

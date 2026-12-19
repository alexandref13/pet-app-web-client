import { fireEvent, render, screen } from '@testing-library/react';

import { Avatar } from '@/shared/components/Avatar/Avatar';
import { AVATAR_LG_SIZE_PX, PET_AVATAR_SIZE_PX } from '@/shared/theme/image-sizes';

describe('Avatar', () => {
  it('foto decorativa (alt vazio) com largura e altura', () => {
    const { container } = render(<Avatar photoUrl="/api/images/x" initials="T" />);

    const image = container.querySelector('img');
    expect(image).toHaveAttribute('alt', '');
    expect(image).toHaveAttribute('width', String(PET_AVATAR_SIZE_PX));
    expect(image).toHaveAttribute('height', String(PET_AVATAR_SIZE_PX));
    expect(screen.queryByText('T')).not.toBeInTheDocument();
  });

  it('sem foto ou com a imagem quebrada: iniciais escondidas do leitor', () => {
    const { container, rerender } = render(<Avatar photoUrl={null} initials="MM" />);
    expect(screen.getByText('MM')).toHaveAttribute('aria-hidden', 'true');

    rerender(<Avatar photoUrl="/api/images/y" initials="MM" />);
    fireEvent.error(container.querySelector('img') as HTMLImageElement);

    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByText('MM')).toHaveAttribute('aria-hidden', 'true');
  });

  it('tamanho lg (conta): 72 px na foto e classe lg nas iniciais', () => {
    const { container, rerender } = render(<Avatar photoUrl="/api/images/z" initials="AS" size="lg" />);
    expect(container.querySelector('img')).toHaveAttribute('width', String(AVATAR_LG_SIZE_PX));

    rerender(<Avatar photoUrl={null} initials="AS" size="lg" />);
    expect(screen.getByText('AS')).toHaveClass('lg');
    expect(screen.getByText('AS')).not.toHaveClass('md');
  });
});

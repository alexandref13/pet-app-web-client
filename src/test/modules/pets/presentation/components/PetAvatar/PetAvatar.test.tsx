import { fireEvent, render, screen } from '@testing-library/react';

import { PetAvatar } from '@/modules/pets/presentation/components/PetAvatar/PetAvatar';
import { PET_AVATAR_SIZE_PX } from '@/shared/theme/image-sizes';

describe('PetAvatar', () => {
  it('foto decorativa (alt vazio) com largura e altura', () => {
    const { container } = render(<PetAvatar photoUrl="/api/images/x" initials="T" />);

    const image = container.querySelector('img');
    expect(image).toHaveAttribute('alt', '');
    expect(image).toHaveAttribute('width', String(PET_AVATAR_SIZE_PX));
    expect(image).toHaveAttribute('height', String(PET_AVATAR_SIZE_PX));
    expect(screen.queryByText('T')).not.toBeInTheDocument();
  });

  it('sem foto ou com a imagem quebrada: iniciais escondidas do leitor', () => {
    const { container, rerender } = render(<PetAvatar photoUrl={null} initials="MM" />);
    expect(screen.getByText('MM')).toHaveAttribute('aria-hidden', 'true');

    rerender(<PetAvatar photoUrl="/api/images/y" initials="MM" />);
    fireEvent.error(container.querySelector('img') as HTMLImageElement);

    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByText('MM')).toHaveAttribute('aria-hidden', 'true');
  });
});

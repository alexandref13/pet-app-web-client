import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

import { StoreCard } from '@/shared/components/StoreCard/StoreCard';
import { renderWithProviders } from '@/test/support/render-with-providers';
import { STORE_PHOTO_SRC } from '@/test/support/stores';

function renderCard(imageUrl: string | null = STORE_PHOTO_SRC) {
  return renderWithProviders(
    <StoreCard name="Pet Shop Amigo" imageUrl={imageUrl} addressLabel="Pinheiros, São Paulo/SP" to="/lojas/abc" />,
  );
}

describe('StoreCard', () => {
  it('o cartão inteiro é um link para o perfil, com nome e endereço no nome acessível', () => {
    renderCard();
    const link = screen.getByRole('link');

    expect(link).toHaveAttribute('href', '/lojas/abc');
    expect(link).toHaveAccessibleName('Pet Shop Amigo Pinheiros, São Paulo/SP');
    expect(screen.getByRole('heading', { level: 2, name: 'Pet Shop Amigo' })).toBeInTheDocument();
  });

  it('a foto é decorativa, carregada sob demanda e com o tamanho reservado', () => {
    const { container } = renderCard();
    const image = container.querySelector('img');

    expect(image).toHaveAttribute('src', STORE_PHOTO_SRC);
    expect(image).toHaveAttribute('alt', '');
    expect(image).toHaveAttribute('loading', 'lazy');
    expect(image).toHaveAttribute('width', '132');
    expect(image).toHaveAttribute('height', '132');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('sem foto mostra o ícone de loja (decorativo)', () => {
    const { container } = renderCard(null);

    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('.placeholder svg')).not.toBeNull();
    expect(container.querySelector('.placeholder')).toHaveAttribute('aria-hidden', 'true');
  });

  it('se a foto falhar troca pelo ícone; uma foto nova tenta de novo', () => {
    const card = (imageUrl: string) => (
      <StoreCard name="Pet Shop Amigo" imageUrl={imageUrl} addressLabel="x" to="/lojas/abc" />
    );
    const { container, rerender } = render(card(STORE_PHOTO_SRC), { wrapper: MemoryRouter });

    fireEvent.error(container.querySelector('img') as HTMLImageElement);
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('.placeholder')).not.toBeNull();

    rerender(card('/api/images/outra'));
    expect(container.querySelector('img')).toHaveAttribute('src', '/api/images/outra');
  });

  it('headingLevel troca o nível do nome', () => {
    renderWithProviders(<StoreCard name="Loja" imageUrl={null} addressLabel="x" to="/lojas/1" headingLevel={3} />);

    expect(screen.getByRole('heading', { level: 3, name: 'Loja' })).toBeInTheDocument();
  });
});

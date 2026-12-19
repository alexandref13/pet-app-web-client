import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';

import { ServiceRow } from '@/modules/stores/presentation/components/ServiceRow/ServiceRow';

const BOOKING_TO = '/lojas/5e110000-0000-4000-8000-000000000001/agendar?servico=c4a10000-0000-4000-8000-000000000001';

function renderRow(overrides: Partial<Parameters<typeof ServiceRow>[0]> = {}) {
  const onBook = vi.fn((event: { preventDefault: () => void }) => event.preventDefault());
  render(
    <MemoryRouter>
      <ServiceRow
        name="Banho e tosa completa"
        imageUrl={null}
        metaLabel="Banho e tosa · 1 h 30 min"
        priceLabel="R$ 70,00"
        sizesLabel="Porte: pequeno e médio"
        bookingTo={BOOKING_TO}
        onBook={onBook}
        {...overrides}
      />
    </MemoryRouter>,
  );
  return { onBook };
}

describe('ServiceRow', () => {
  it('nome em h3, tipo · duração, preço e portes', () => {
    renderRow();

    expect(screen.getByRole('heading', { level: 3, name: 'Banho e tosa completa' })).toBeInTheDocument();
    expect(screen.getByText('Banho e tosa · 1 h 30 min')).toBeInTheDocument();
    expect(screen.getByText('R$ 70,00')).toBeInTheDocument();
    expect(screen.getByText('Porte: pequeno e médio')).toBeInTheDocument();
  });

  it('sem porte conhecido: sem a linha de porte', () => {
    renderRow({ sizesLabel: null });

    expect(screen.queryByText(/Porte/)).not.toBeInTheDocument();
  });

  it('"Agendar" é um link para o agendamento, com o nome do serviço no nome acessível', () => {
    renderRow();
    const link = screen.getByRole('link', { name: 'Agendar Banho e tosa completa' });

    expect(link).toHaveAttribute('href', BOOKING_TO);
    expect(link).toHaveTextContent(/^Agendar$/);
  });

  it('Enter no "Agendar" chama onBook', async () => {
    const { onBook } = renderRow();
    const user = userEvent.setup();

    screen.getByRole('link', { name: /^Agendar/ }).focus();
    await user.keyboard('{Enter}');

    expect(onBook).toHaveBeenCalledTimes(1);
  });

  it('miniatura decorativa (sem foto: caixa neutra)', () => {
    renderRow();

    expect(screen.getByTestId('thumbnail-placeholder')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});

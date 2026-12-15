import { render, screen } from '@testing-library/react';

import { PlaceholderPage } from '@/navigation/PlaceholderPage/PlaceholderPage';

describe('PlaceholderPage', () => {
  it('mostra o h1 da aba e o estado vazio "Em breve" com o ícone da aba decorativo', () => {
    const { container } = render(<PlaceholderPage title="Agenda" icon="calendar" />);

    expect(screen.getByRole('heading', { level: 1, name: 'Agenda' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Em breve' })).toBeInTheDocument();
    expect(screen.getByText('Esta parte do site ainda está sendo construída.')).toBeInTheDocument();
    const icon = container.querySelector('svg');
    expect(icon?.closest('[aria-hidden="true"]')).not.toBeNull();
  });
});

import { screen, within } from '@testing-library/react';
import { createRef } from 'react';
import { Route, Routes, useLocation } from 'react-router';
import userEvent from '@testing-library/user-event';

import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { renderWithProviders } from '@/test/support/render-with-providers';

function Destination() {
  const location = useLocation();
  return <p>destino {JSON.stringify(location.state)}</p>;
}

describe('ButtonLink', () => {
  it('deve ser um link com href e nome', () => {
    renderWithProviders(<ButtonLink to="/produtos/novo" label="Cadastrar produto" />);

    expect(screen.getByRole('link', { name: 'Cadastrar produto' })).toHaveAttribute('href', '/produtos/novo');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('deve navegar levando o estado', async () => {
    renderWithProviders(
      <Routes>
        <Route path="/" element={<ButtonLink to="/destino" state={{ listSearch: '?pagina=2' }} label="Ir" variant="secondary" />} />
        <Route path="/destino" element={<Destination />} />
      </Routes>,
    );

    await userEvent.click(screen.getByRole('link', { name: 'Ir' }));

    expect(screen.getByText('destino {"listSearch":"?pagina=2"}')).toBeInTheDocument();
  });

  it('deve repassar o ref ao ancora', () => {
    const ref = createRef<HTMLAnchorElement>();
    renderWithProviders(<ButtonLink ref={ref} to="/x" label="X" />);

    expect(ref.current).toBe(screen.getByRole('link', { name: 'X' }));
  });

  it('icone decorativo; rotulo curto com complemento so para o leitor', () => {
    renderWithProviders(
      <ButtonLink
        to="/pets/novo"
        label="Cadastrar pet"
        shortLabel="Novo"
        shortLabelSuffix=" pet"
        icon={<svg data-testid="icone" />}
      />,
    );

    const link = screen.getByRole('link');
    expect(screen.getByTestId('icone').parentElement).toHaveAttribute('aria-hidden', 'true');
    expect(within(link).getByText('Novo')).toHaveClass('shortLabel');
    expect(within(link).getByText('Novo')).toHaveTextContent(/^Novo pet$/);
    expect(within(link).getByText('pet')).toHaveClass('shortLabelSuffix');
    expect(within(link).getByText('Cadastrar pet')).toHaveClass('longLabel');
  });

  it('WC-012: labelSuffix so para o leitor de tela; o nome comeca pelo texto visivel', () => {
    renderWithProviders(<ButtonLink to="/agenda/1" label="Ver detalhes" labelSuffix="do agendamento" />);

    const link = screen.getByRole('link', { name: 'Ver detalhes do agendamento' });
    expect(within(link).getByText('do agendamento')).toHaveClass('visually-hidden');
    expect(link).toHaveTextContent('Ver detalhes do agendamento');
  });
});

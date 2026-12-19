import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { Button } from '@/shared/components/Button/Button';

describe('Button', () => {
  it('deve chamar onClick ao clicar e ter type button por padrao', async () => {
    const onClick = vi.fn();
    render(<Button label="Salvar" onClick={onClick} />);

    const button = screen.getByRole('button', { name: 'Salvar' });
    await userEvent.click(button);

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(button).toHaveAttribute('type', 'button');
  });

  it('deve ficar desabilitado e ocupado enquanto carrega', async () => {
    const onClick = vi.fn();
    render(<Button label="Salvar" isLoading onClick={onClick} />);

    const button = screen.getByRole('button', { name: 'Salvar' });
    await userEvent.click(button);

    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(onClick).not.toHaveBeenCalled();
  });

  it('WEB-018: o ícone é decorativo e o nome do botão continua sendo o label', () => {
    render(<Button label="Sair" icon={<svg data-testid="ic" />} />);

    const button = screen.getByRole('button', { name: 'Sair' });
    expect(button.textContent).toBe('Sair');
    expect(screen.getByTestId('ic').parentElement).toHaveAttribute('aria-hidden', 'true');
    expect(button.firstElementChild).toBe(screen.getByTestId('ic').parentElement);
  });

  it('WC-005: trailingIcon vem depois do texto, decorativo, e o nome continua sendo o label', () => {
    render(<Button label="Continuar" icon={<svg data-testid="lead" />} trailingIcon={<svg data-testid="trail" />} />);

    const button = screen.getByRole('button', { name: 'Continuar' });
    const trailing = screen.getByTestId('trail').parentElement;
    expect(button.textContent).toBe('Continuar');
    expect(trailing).toHaveAttribute('aria-hidden', 'true');
    expect(trailing).toHaveClass('icon');
    expect(button.lastElementChild).toBe(trailing);
    expect(button.firstElementChild).toBe(screen.getByTestId('lead').parentElement);
  });

  it('WC-005: sem trailingIcon nada sobra depois do texto', () => {
    render(<Button label="Continuar" />);

    expect(screen.getByRole('button', { name: 'Continuar' }).lastElementChild).toBe(screen.getByText('Continuar'));
  });

  it('WEB-018: carregando mostra só o spinner, sem o ícone', () => {
    render(<Button label="Sair" isLoading icon={<svg data-testid="ic" />} />);

    expect(screen.queryByTestId('ic')).not.toBeInTheDocument();
  });

  it('WEB-018: variant quiet usa a classe quiet e as demais continuam', () => {
    const { rerender } = render(<Button label="A" variant="quiet" />);
    expect(screen.getByRole('button', { name: 'A' })).toHaveClass('button', 'quiet');

    for (const variant of ['primary', 'secondary', 'danger'] as const) {
      rerender(<Button label="A" variant={variant} />);
      expect(screen.getByRole('button', { name: 'A' })).toHaveClass('button', variant);
      expect(screen.getByRole('button', { name: 'A' })).not.toHaveClass('quiet');
    }
  });

  it('WEB-018: labelClassName vai só no texto (ex.: visually-hidden) e o nome acessível não muda', () => {
    render(<Button label="Menu lateral" variant="quiet" labelClassName="visually-hidden" />);

    const button = screen.getByRole('button', { name: 'Menu lateral' });
    expect(screen.getByText('Menu lateral')).toHaveClass('visually-hidden');
    expect(button).not.toHaveClass('visually-hidden');
  });

  it('WEB-018: repassa o ref ao <button>', () => {
    let element: HTMLButtonElement | null = null;
    render(<Button label="A" ref={(node) => { element = node; }} />);

    expect(element).toBe(screen.getByRole('button', { name: 'A' }));
  });

  it('aria-busy sem isLoading: ocupado, mas habilitado (o foco fica no botão)', () => {
    render(<Button label="Mais" aria-busy aria-disabled />);
    const button = screen.getByRole('button', { name: 'Mais' });

    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).not.toBeDisabled();
  });

  it('sem aria-busy nem isLoading: sem o atributo', () => {
    render(<Button label="Mais" />);

    expect(screen.getByRole('button', { name: 'Mais' })).not.toHaveAttribute('aria-busy');
  });

  it('WC-017: labelSuffix so para o leitor de tela; o nome contem o texto visivel com o espaco', () => {
    render(<Button label="Confirmar" labelSuffix="agendamento" />);

    const button = screen.getByRole('button', { name: 'Confirmar agendamento' });
    expect(screen.getByText('agendamento')).toHaveClass('visually-hidden');
    expect(button).toHaveTextContent('Confirmar agendamento');
  });
});

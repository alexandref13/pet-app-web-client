import { createRef } from 'react';
import { render, screen } from '@testing-library/react';

import { TextField } from '@/shared/components/TextField/TextField';

describe('TextField', () => {
  it('deve ligar o label ao input', () => {
    render(<TextField label="E-mail" />);

    expect(screen.getByLabelText('E-mail')).toBeInTheDocument();
  });

  it('deve marcar o erro com aria-invalid e como descricao acessivel', () => {
    render(<TextField label="E-mail" error="Informe o e-mail." />);

    const input = screen.getByLabelText('E-mail');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Informe o e-mail.');
  });

  it('nao deve marcar invalido sem erro', () => {
    render(<TextField label="E-mail" />);

    expect(screen.getByLabelText('E-mail')).not.toHaveAttribute('aria-invalid');
    expect(screen.getByLabelText('E-mail')).not.toHaveAttribute('aria-describedby');
  });

  it('deve incluir a dica e o erro na descricao', () => {
    render(<TextField label="Senha" hint="Mínimo 8." error="Muito curta." />);

    expect(screen.getByLabelText('Senha')).toHaveAccessibleDescription('Mínimo 8. Muito curta.');
  });

  it('deve renderizar o acessorio e repassar o ref', () => {
    const ref = createRef<HTMLInputElement>();
    render(<TextField ref={ref} label="Senha" accessory={<button type="button">Mostrar</button>} />);

    expect(screen.getByRole('button', { name: 'Mostrar' })).toBeInTheDocument();
    expect(ref.current).toBe(screen.getByLabelText('Senha'));
  });

  it('WC-014: o erro vem com ícone decorativo e a caixa ganha o estilo de erro', () => {
    render(<TextField label="E-mail" error="Informe o e-mail." />);

    const message = screen.getByText('Informe o e-mail.');
    expect(message.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByLabelText('E-mail').parentElement).toHaveClass('invalid');
  });

  it('WC-014: o ícone de antes do texto é decorativo e não entra no nome nem na descrição', () => {
    render(<TextField label="E-mail" icon={<svg data-testid="mail" />} />);

    const input = screen.getByLabelText('E-mail');
    expect(screen.getByTestId('mail').parentElement).toHaveAttribute('aria-hidden', 'true');
    expect(input).toHaveAccessibleName('E-mail');
    expect(input).not.toHaveAttribute('aria-describedby');
    expect(input.parentElement).not.toHaveClass('invalid');
  });
});

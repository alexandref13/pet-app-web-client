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
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { TextAreaField } from '@/shared/components/TextAreaField/TextAreaField';

describe('TextAreaField', () => {
  it('deve ligar label, dica e erro ao textarea', () => {
    render(<TextAreaField label="Descrição (opcional)" hint="Até 1000 caracteres." error="Muito longa." />);

    const field = screen.getByRole('textbox', { name: 'Descrição (opcional)' });
    expect(field.tagName).toBe('TEXTAREA');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveAccessibleDescription('Até 1000 caracteres. Muito longa.');
  });

  it('nao deve marcar invalido sem erro', () => {
    render(<TextAreaField label="Descrição" />);

    expect(screen.getByRole('textbox', { name: 'Descrição' })).not.toHaveAttribute('aria-invalid');
  });

  it('deve repassar ref, value e eventos', async () => {
    const onChange = vi.fn();
    render(<TextAreaField label="Descrição" onChange={onChange} />);

    await userEvent.type(screen.getByRole('textbox', { name: 'Descrição' }), 'oi');

    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('isHintError poe a dica no estilo de erro; sem ele a dica e normal', () => {
    const { rerender } = render(<TextAreaField label="Obs" hint="1001 de 1000" isHintError />);
    expect(screen.getByText('1001 de 1000')).toHaveClass('hintError');

    rerender(<TextAreaField label="Obs" hint="1001 de 1000" />);

    expect(screen.getByText('1001 de 1000')).not.toHaveClass('hintError');
  });

  it('WC-017: contador ligado depois da dica (e antes do erro) por aria-describedby', () => {
    render(<TextAreaField label="Obs" hint="A loja lê." counter="12/500" error="Muito longo." />);

    expect(screen.getByRole('textbox', { name: 'Obs' })).toHaveAccessibleDescription('A loja lê. 12/500 Muito longo.');
  });

  it('WC-017: sem contador, a dica fica sozinha (nada a mais na descricao)', () => {
    render(<TextAreaField label="Obs" hint="A loja lê." />);

    expect(screen.getByRole('textbox', { name: 'Obs' })).toHaveAccessibleDescription('A loja lê.');
  });
});

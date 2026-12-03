import { render, screen } from '@testing-library/react';

import { SelectField } from '@/shared/components/SelectField/SelectField';

describe('SelectField', () => {
  it('deve ligar o label ao select e mostrar as opcoes', () => {
    render(
      <SelectField label="Tipo">
        <option value="">Selecione</option>
        <option value="A">Alfa</option>
      </SelectField>,
    );

    const select = screen.getByRole('combobox', { name: 'Tipo' });
    expect(select).toBeInTheDocument();
    expect(screen.getAllByRole('option')).toHaveLength(2);
    expect(select).not.toHaveAttribute('aria-invalid');
    expect(select).not.toHaveAttribute('aria-describedby');
  });

  it('deve descrever o select pela dica e pelo erro e marcar aria-invalid', () => {
    render(
      <SelectField label="Tipo" hint="Escolha um." error="Informe o tipo.">
        <option value="">Selecione</option>
      </SelectField>,
    );

    const select = screen.getByRole('combobox', { name: 'Tipo' });
    expect(select).toHaveAttribute('aria-invalid', 'true');
    expect(select).toHaveAccessibleDescription('Escolha um. Informe o tipo.');
  });

  it('deve repassar atributos e ref ao select', () => {
    const ref = { current: null as HTMLSelectElement | null };
    render(
      <SelectField label="Tipo" ref={ref} aria-required="true" defaultValue="A">
        <option value="A">Alfa</option>
      </SelectField>,
    );

    expect(ref.current).toBe(screen.getByRole('combobox', { name: 'Tipo' }));
    expect(ref.current).toHaveAttribute('aria-required', 'true');
  });
});

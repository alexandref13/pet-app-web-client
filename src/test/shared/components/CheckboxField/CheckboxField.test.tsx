import { readFileSync } from 'node:fs';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { CheckboxField } from '@/shared/components/CheckboxField/CheckboxField';

describe('CheckboxField', () => {
  it('caixa nativa com o rotulo como nome, dica ligada e clique no texto marca', async () => {
    const onChange = vi.fn();
    render(<CheckboxField label="Adicionar endereço" hint="Opcional." onChange={onChange} />);
    const checkbox = screen.getByRole('checkbox', { name: 'Adicionar endereço' });

    expect(checkbox).toHaveAccessibleDescription('Opcional.');
    await userEvent.click(screen.getByText('Adicionar endereço'));

    expect(checkbox).toBeChecked();
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('sem dica, sem aria-describedby', () => {
    render(<CheckboxField label="Usar como endereço padrão" />);

    expect(screen.getByRole('checkbox')).not.toHaveAttribute('aria-describedby');
  });

  it('alvo de 44 px na linha do rotulo (o jsdom nao aplica CSS)', () => {
    const css = readFileSync('src/shared/components/CheckboxField/CheckboxField.module.css', 'utf8');

    expect(css).toMatch(/\.checkbox \{[^}]*min-height: var\(--touch-target\);/);
  });
});

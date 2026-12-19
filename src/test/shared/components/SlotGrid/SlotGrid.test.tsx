import { readFileSync } from 'node:fs';

import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';

import type { ChoiceGroupHandle } from '@/shared/components/ChoiceChip/ChoiceChip';
import { SlotGrid, type SlotChoiceGroup } from '@/shared/components/SlotGrid/SlotGrid';

const GROUPS: SlotChoiceGroup[] = [
  {
    id: 'morning',
    label: 'Manhã',
    slots: [
      { value: '2026-12-05T12:00:00Z', label: '09:00', accessibleLabel: '09:00, sábado, 5 de dezembro' },
      { value: '2026-12-05T13:30:00Z', label: '10:30', accessibleLabel: '10:30, sábado, 5 de dezembro' },
    ],
  },
  { id: 'afternoon', label: 'Tarde', slots: [{ value: '2026-12-05T17:00:00Z', label: '14:00', accessibleLabel: '14:00, sábado, 5 de dezembro' }] },
];

function Controlled({ error, handle }: { error?: string; handle?: React.Ref<ChoiceGroupHandle> }) {
  const [value, setValue] = useState<string | null>(null);
  return <SlotGrid ref={handle} legend="Horário" name="slot" groups={GROUPS} value={value} onChange={setValue} error={error} />;
}

describe('SlotGrid', () => {
  it('um grupo "Horario" com um subgrupo por periodo', () => {
    render(<Controlled />);

    const group = screen.getByRole('group', { name: 'Horário' });
    expect(within(group).getByRole('group', { name: 'Manhã' })).toBeInTheDocument();
    expect(within(screen.getByRole('group', { name: 'Tarde' })).getAllByRole('radio')).toHaveLength(1);
    expect(screen.getAllByRole('radio').every((radio) => !(radio as HTMLInputElement).checked)).toBe(true);
  });

  it('clique escolhe e as setas passam de um periodo ao outro', async () => {
    render(<Controlled />);
    const user = userEvent.setup();

    await user.click(screen.getByRole('radio', { name: '10:30, sábado, 5 de dezembro' }));
    await user.keyboard('{ArrowDown}');

    expect(screen.getByRole('radio', { name: '14:00, sábado, 5 de dezembro' })).toBeChecked();
  });

  it('focus() sem escolha vai ao primeiro horario; erro ligado ao grupo', () => {
    const handle = createRef<ChoiceGroupHandle>();
    render(<Controlled handle={handle} error="Escolha um horário." />);

    act(() => handle.current?.focus());

    expect(screen.getByRole('radio', { name: /^09:00/ })).toHaveFocus();
    expect(screen.getByRole('group', { name: 'Horário' })).toHaveAccessibleDescription('Escolha um horário.');
    expect(screen.getByRole('radio', { name: /^09:00/ })).toHaveAttribute('aria-invalid', 'true');
  });

  it('CSS: grade auto-fill de 80 px (2+ colunas a 320) e chip de 44 px de altura', () => {
    const css = readFileSync('src/shared/components/SlotGrid/SlotGrid.module.css', 'utf8');
    const chip = readFileSync('src/shared/components/ChoiceChip/ChoiceChip.module.css', 'utf8');
    const tokens = readFileSync('src/shared/theme/tokens.css', 'utf8');

    expect(css).toMatch(/repeat\(auto-fill, minmax\(min\(100%, var\(--slot-chip-min-width\)\), 1fr\)\)/);
    expect(tokens).toMatch(/--slot-chip-min-width:\s*80px/);
    expect(chip).toMatch(/\.face \{[^}]*min-height: var\(--touch-target\)/);
  });
});

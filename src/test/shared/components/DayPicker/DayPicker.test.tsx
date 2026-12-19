import { readFileSync } from 'node:fs';

import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';

import type { ChoiceGroupHandle } from '@/shared/components/ChoiceChip/ChoiceChip';
import { DayPicker, type DayChoice } from '@/shared/components/DayPicker/DayPicker';

const DAYS: DayChoice[] = [
  { value: '2026-12-04', weekdayLabel: 'Sex', dayLabel: '4/12', countLabel: '2 horários', isAvailable: true, accessibleLabel: 'sexta-feira, 4 de dezembro, 2 horários' },
  { value: '2026-12-05', weekdayLabel: 'Sáb', dayLabel: '5/12', countLabel: 'Sem horários', isAvailable: false, accessibleLabel: 'sábado, 5 de dezembro, sem horários' },
  { value: '2026-12-06', weekdayLabel: 'Dom', dayLabel: '6/12', countLabel: '1 horário', isAvailable: true, accessibleLabel: 'domingo, 6 de dezembro, 1 horário' },
];

function Controlled({ initial = null, error, handle }: { initial?: string | null; error?: string; handle?: React.Ref<ChoiceGroupHandle> }) {
  const [value, setValue] = useState<string | null>(initial);
  return <DayPicker ref={handle} legend="Dia" name="day" days={DAYS} value={value} onChange={setValue} error={error} />;
}

describe('DayPicker', () => {
  it('grupo de radios "Dia" com o nome completo de cada dia; dia sem horario desabilitado', () => {
    render(<Controlled initial="2026-12-04" />);

    expect(screen.getByRole('group', { name: 'Dia' }).tagName).toBe('FIELDSET');
    expect(screen.getByRole('radio', { name: 'sexta-feira, 4 de dezembro, 2 horários' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'sábado, 5 de dezembro, sem horários' })).toBeDisabled();
    expect(screen.getByText('Sem horários')).toBeInTheDocument();
  });

  it('setas pulam o dia desabilitado', async () => {
    render(<Controlled initial="2026-12-04" />);
    const user = userEvent.setup();

    await user.click(screen.getByRole('radio', { name: /4 de dezembro/ }));
    await user.keyboard('{ArrowRight}');

    expect(screen.getByRole('radio', { name: /6 de dezembro/ })).toBeChecked();
    expect(screen.getByRole('radio', { name: /6 de dezembro/ })).toHaveFocus();
  });

  it('focus() vai ao marcado ou ao primeiro disponivel; erro ligado ao grupo', () => {
    const handle = createRef<ChoiceGroupHandle>();
    render(<Controlled handle={handle} error="Escolha um dia." />);

    act(() => handle.current?.focus());

    expect(screen.getByRole('radio', { name: /4 de dezembro/ })).toHaveFocus();
    expect(screen.getByRole('group', { name: 'Dia' })).toHaveAccessibleDescription('Escolha um dia.');
  });

  it('CSS: grade auto-fill com o minimo de 72 px, sem @media', () => {
    const css = readFileSync('src/shared/components/DayPicker/DayPicker.module.css', 'utf8');
    const tokens = readFileSync('src/shared/theme/tokens.css', 'utf8');

    expect(css).toMatch(/grid-template-columns:\s*repeat\(auto-fill, minmax\(min\(100%, var\(--day-chip-min-width\)\), 1fr\)\)/);
    expect(css.replace(/\/\*[\s\S]*?\*\//g, '')).not.toContain('@media');
    expect(tokens).toMatch(/--day-chip-min-width:\s*72px/);
  });

  it('CSS: a contagem quebra sempre no espaco (min-content), mesma altura em todos os chips', () => {
    const css = readFileSync('src/shared/components/DayPicker/DayPicker.module.css', 'utf8');

    expect(css).toMatch(/\.count \{[^}]*inline-size: min-content;/);
    expect(css).not.toMatch(/\.count \{[^}]*white-space: nowrap/);
  });
});

import { readFileSync } from 'node:fs';

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';

import { SegmentedField, type SegmentedFieldHandle } from '@/shared/components/SegmentedField/SegmentedField';

const OPTIONS = [
  { value: 'yes', label: 'Sim' },
  { value: 'no', label: 'Não' },
  { value: 'unknown', label: 'Não informado' },
] as const;

type Value = (typeof OPTIONS)[number]['value'];

function Controlled({ initial = '', error }: { initial?: Value | ''; error?: string }) {
  const [value, setValue] = useState<Value | ''>(initial);
  return (
    <>
      <button type="button">Antes</button>
      <SegmentedField label="Vacinado" name="isVaccinated" options={OPTIONS} value={value} onChange={setValue} error={error} />
      <button type="button">Depois</button>
    </>
  );
}

describe('SegmentedField', () => {
  it('e um grupo de radios nativos com nome pela legend', () => {
    render(<Controlled initial="unknown" />);

    const group = screen.getByRole('group', { name: 'Vacinado' });
    expect(group.tagName).toBe('FIELDSET');
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(screen.getByRole('radio', { name: 'Não informado' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Sim' })).not.toBeChecked();
  });

  it('clique escolhe a opcao', async () => {
    render(<Controlled initial="unknown" />);

    await userEvent.click(screen.getByText('Sim'));

    expect(screen.getByRole('radio', { name: 'Sim' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Não informado' })).not.toBeChecked();
  });

  it('Tab entra no checado e as setas trocam a opcao', async () => {
    const user = userEvent.setup();
    render(<Controlled initial="no" />);
    screen.getByRole('button', { name: 'Antes' }).focus();

    await user.tab();
    expect(screen.getByRole('radio', { name: 'Não' })).toHaveFocus();

    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'Não informado' })).toHaveFocus();
    expect(screen.getByRole('radio', { name: 'Não informado' })).toBeChecked();

    await user.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(screen.getByRole('radio', { name: 'Sim' })).toBeChecked();

    await user.tab();
    expect(screen.getByRole('button', { name: 'Depois' })).toHaveFocus();
  });

  it('erro ligado ao grupo por aria-describedby e aria-invalid nas opcoes', () => {
    render(<Controlled error="Informe o porte do pet." />);

    expect(screen.getByRole('group', { name: 'Vacinado' })).toHaveAccessibleDescription('Informe o porte do pet.');
    screen.getAllByRole('radio').forEach((radio) => expect(radio).toHaveAttribute('aria-invalid', 'true'));
  });

  it('sem erro nao tem descricao nem aria-invalid', () => {
    render(<Controlled />);

    expect(screen.getByRole('group', { name: 'Vacinado' })).not.toHaveAttribute('aria-describedby');
    screen.getAllByRole('radio').forEach((radio) => expect(radio).not.toHaveAttribute('aria-invalid'));
  });

  it.each([
    ['o checado', 'no' as const, 'Não'],
    ['a primeira opcao quando nada esta escolhido', '' as const, 'Sim'],
  ])('focus() vai para %s', (_label, value, expected) => {
    const ref = createRef<SegmentedFieldHandle>();
    render(<SegmentedField ref={ref} label="Vacinado" name="v" options={OPTIONS} value={value} onChange={vi.fn()} />);

    ref.current?.focus();

    expect(screen.getByRole('radio', { name: expected })).toHaveFocus();
  });

  it('required marca os radios como obrigatorios', () => {
    render(<SegmentedField label="Porte" name="size" options={OPTIONS} value="" onChange={vi.fn()} required />);

    screen.getAllByRole('radio').forEach((radio) => expect(radio).toBeRequired());
  });
});

// O jsdom não aplica CSS: as regras de largura estreita (320 px) são lidas do arquivo
describe('SegmentedField.module.css (celular primeiro)', () => {
  const css = readFileSync('src/shared/components/SegmentedField/SegmentedField.module.css', 'utf8');
  const rule = (selector: string) => new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? '';

  it('as opcoes quebram linha e o grupo pode encolher (sem rolagem lateral)', () => {
    expect(rule('.options')).toMatch(/flex-wrap:\s*wrap/);
    expect(rule('.field')).toMatch(/min-inline-size:\s*0/);
    expect(rule('.option')).toMatch(/max-width:\s*100%/);
    expect(rule('.pill')).not.toMatch(/white-space:\s*nowrap/);
    expect(rule('.pill')).toMatch(/overflow-wrap:\s*break-word/);
  });

  it('cada pilula tem alvo de toque de 44 px (min-height, cresce com o zoom)', () => {
    expect(rule('.pill')).toMatch(/min-height:\s*var\(--touch-target\)/);
    expect(rule('.pill')).toMatch(/min-width:\s*var\(--touch-target\)/);
    expect(rule('.pill')).not.toMatch(/(?:^|;)\s*height:/);
  });

  it('o anel de foco do radio escondido aparece na pilula e o estado marcado tem o visto', () => {
    expect(rule('.input:focus-visible + .pill')).toMatch(/outline:/);
    expect(rule('.input:checked + .pill .check')).toMatch(/display:\s*inline-flex/);
  });
});

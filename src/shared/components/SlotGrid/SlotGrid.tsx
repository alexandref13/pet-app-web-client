import { useId, useImperativeHandle, useRef, type ReactNode, type Ref } from 'react';

import { ChoiceChip, type ChoiceGroupHandle } from '@/shared/components/ChoiceChip/ChoiceChip';
import { AlertCircleIcon } from '@/shared/components/Icon/icons';

import styles from './SlotGrid.module.css';

export type SlotChoice = { value: string; label: string; accessibleLabel: string };
export type SlotChoiceGroup = { id: string; label: string; slots: readonly SlotChoice[] };

type SlotGridProps = {
  legend: string;
  name: string;
  // Períodos (Manhã/Tarde/Noite) já sem os vazios
  groups: readonly SlotChoiceGroup[];
  value: string | null;
  onChange: (value: string) => void;
  error?: string;
  // Ícone decorativo ao lado do nome de cada período
  periodIcon?: ReactNode;
  ref?: Ref<ChoiceGroupHandle>;
};

// Horários de um dia (design v1 frame 06 .slots): um grupo de rádios "Horário" (as setas passam por todos os
// períodos) com um subgrupo rotulado por período; grade de 2+ colunas a 320 px.
export function SlotGrid({ legend, name, groups, value, onChange, error, periodIcon, ref }: SlotGridProps) {
  const baseId = useId();
  const errorId = `${baseId}-error`;
  const inputsRef = useRef(new Map<string, HTMLInputElement>());

  useImperativeHandle(
    ref,
    () => ({
      focus: () => {
        const first = groups[0]?.slots[0]?.value;
        const target = (value !== null ? inputsRef.current.get(value) : undefined) ?? (first ? inputsRef.current.get(first) : undefined);
        target?.focus();
      },
    }),
    [groups, value],
  );

  return (
    <fieldset className={styles.field} aria-describedby={error ? errorId : undefined}>
      <legend className={styles.legend}>{legend}</legend>
      {groups.map((group) => {
        const labelId = `${baseId}-${group.id}`;
        return (
          <div key={group.id} role="group" aria-labelledby={labelId} className={styles.group}>
            <p id={labelId} className={styles.period}>
              {periodIcon}
              {group.label}
            </p>
            <div className={styles.grid}>
              {group.slots.map((slot) => (
                <ChoiceChip
                  key={slot.value}
                  name={name}
                  value={slot.value}
                  checked={slot.value === value}
                  accessibleLabel={slot.accessibleLabel}
                  invalid={Boolean(error)}
                  onChange={onChange}
                  inputRef={(element) => {
                    if (element) inputsRef.current.set(slot.value, element);
                    else inputsRef.current.delete(slot.value);
                  }}
                >
                  {slot.label}
                </ChoiceChip>
              ))}
            </div>
          </div>
        );
      })}
      {error ? (
        <p id={errorId} className={styles.error}>
          <AlertCircleIcon />
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

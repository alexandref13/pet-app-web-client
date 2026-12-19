import { useId, useImperativeHandle, useRef, type Ref } from 'react';

import { ChoiceChip, type ChoiceGroupHandle } from '@/shared/components/ChoiceChip/ChoiceChip';
import { AlertCircleIcon } from '@/shared/components/Icon/icons';

import styles from './DayPicker.module.css';

export type DayChoice = {
  value: string;
  // "Sáb"
  weekdayLabel: string;
  // "5/12"
  dayLabel: string;
  // "3 horários" / "Sem horários"
  countLabel: string;
  isAvailable: boolean;
  accessibleLabel: string;
};

type DayPickerProps = {
  legend: string;
  name: string;
  days: readonly DayChoice[];
  // null = nenhum escolhido
  value: string | null;
  onChange: (value: string) => void;
  error?: string;
  ref?: Ref<ChoiceGroupHandle>;
};

// Dias da janela (design v1 frame 06 .days): grupo de rádios "Dia" em grade que se ajusta à largura (≥ 3 colunas a
// 320 px); dia sem horário fica desabilitado com "Sem horários".
export function DayPicker({ legend, name, days, value, onChange, error, ref }: DayPickerProps) {
  const errorId = useId();
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

  useImperativeHandle(
    ref,
    () => ({
      focus: () => {
        const checked = days.findIndex((day) => day.value === value && day.isAvailable);
        const index = checked >= 0 ? checked : days.findIndex((day) => day.isAvailable);
        if (index >= 0) inputsRef.current[index]?.focus();
      },
    }),
    [days, value],
  );

  return (
    <fieldset className={styles.field} aria-describedby={error ? errorId : undefined}>
      <legend className={styles.legend}>{legend}</legend>
      <div className={styles.grid}>
        {days.map((day, index) => (
          <ChoiceChip
            key={day.value}
            name={name}
            value={day.value}
            checked={day.value === value}
            disabled={!day.isAvailable}
            accessibleLabel={day.accessibleLabel}
            invalid={Boolean(error)}
            onChange={onChange}
            inputRef={(element) => {
              inputsRef.current[index] = element;
            }}
          >
            <span className={styles.weekday}>{day.weekdayLabel}</span>
            <span className={styles.day}>{day.dayLabel}</span>
            <span className={styles.count}>{day.countLabel}</span>
          </ChoiceChip>
        ))}
      </div>
      {error ? (
        <p id={errorId} className={styles.error}>
          <AlertCircleIcon />
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

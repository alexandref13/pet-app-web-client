import { useId, useImperativeHandle, useRef, type Ref } from 'react';

import { AlertCircleIcon, CheckIcon } from '@/shared/components/Icon/icons';

import styles from './SegmentedField.module.css';

export type SegmentedOption<T extends string> = { value: T; label: string };

// O que o RHF precisa (useController guarda só o focus): foco no checado, ou no primeiro sem nenhum checado
export type SegmentedFieldHandle = { focus: () => void };

type SegmentedFieldProps<T extends string> = {
  label: string;
  name: string;
  options: readonly SegmentedOption<T>[];
  // '' = nenhum escolhido (Tab entra na primeira opção)
  value: T | '';
  onChange: (value: T) => void;
  onBlur?: () => void;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  ref?: Ref<SegmentedFieldHandle>;
};

// Escolha única em pílulas (design v1 "segmented"): grupo de rádios nativos (fieldset + legend). Setas trocam a
// opção e Tab entra no checado, como no navegador; as pílulas quebram linha em telas estreitas.
export function SegmentedField<T extends string>({
  label,
  name,
  options,
  value,
  onChange,
  onBlur,
  error,
  required = false,
  disabled = false,
  ref,
}: SegmentedFieldProps<T>) {
  const errorId = useId();
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

  useImperativeHandle(
    ref,
    () => ({
      focus: () => {
        const index = options.findIndex((option) => option.value === value);
        inputsRef.current[Math.max(index, 0)]?.focus();
      },
    }),
    [options, value],
  );

  return (
    <fieldset className={styles.field} aria-describedby={error ? errorId : undefined}>
      <legend className={styles.legend}>{label}</legend>
      <div className={styles.options}>
        {options.map((option, index) => (
          <label key={option.value} className={styles.option}>
            <input
              ref={(element) => {
                inputsRef.current[index] = element;
              }}
              className={styles.input}
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              required={required}
              disabled={disabled}
              aria-invalid={error ? true : undefined}
              onChange={() => onChange(option.value)}
              onBlur={onBlur}
            />
            <span className={styles.pill}>
              {/* Escolhido não só pela cor: o visto aparece só na opção marcada */}
              <span className={styles.check} aria-hidden="true">
                <CheckIcon />
              </span>
              {option.label}
            </span>
          </label>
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

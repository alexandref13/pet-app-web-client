import {
  useId,
  useImperativeHandle,
  useRef,
  type ChangeEvent,
  type ClipboardEvent,
  type FocusEvent,
  type KeyboardEvent,
  type Ref,
} from 'react';

import { AlertCircleIcon } from '@/shared/components/Icon/icons';

import { fillSlots, firstEmptyIndex, fromSlots, isComplete, onlyDigits, toSlots, typedDigits } from './otp-slots';

import styles from './OtpField.module.css';

const DEFAULT_LENGTH = 6;

export type OtpFieldHandle = { focus: () => void };

export type OtpFieldProps = {
  // Legenda visível do grupo (ex.: "Código de verificação")
  label: string;
  // Dígitos por caixa; caixa vazia no meio = espaço (ver otp-slots.ts)
  value: string;
  onChange: (value: string) => void;
  // Quando o foco sai do grupo inteiro (o RHF marca o campo como tocado)
  onBlur?: () => void;
  // Chamado quando a digitação, colagem ou autopreenchimento completa a última caixa vazia
  onComplete?: (code: string) => void;
  name?: string;
  length?: number;
  hint?: string;
  error?: string;
  autoFocus?: boolean;
  // focus(): primeira caixa vazia (ou a primeira, se todas preenchidas). Usado pelo setFocus/setError do RHF.
  ref?: Ref<OtpFieldHandle>;
};

// Código de verificação com uma caixa por dígito. O valor vive no formulário (controlado); as caixas são só a
// forma de digitar. A 1ª caixa tem autoComplete="one-time-code": o código inteiro autopreenchido nela se espalha.
export function OtpField({
  label,
  value,
  onChange,
  onBlur,
  onComplete,
  name,
  length = DEFAULT_LENGTH,
  hint,
  error,
  autoFocus,
  ref,
}: OtpFieldProps) {
  const groupId = useId();
  const legendId = `${groupId}-label`;
  const hintId = `${groupId}-hint`;
  const errorId = `${groupId}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ') || undefined;
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const slots = toSlots(value, length);

  function focusBox(index: number) {
    inputsRef.current[Math.min(Math.max(index, 0), length - 1)]?.focus();
  }

  useImperativeHandle(
    ref,
    () => ({
      // Lê o DOM (e não o value do último render): logo após limpar o valor o foco ainda acha a 1ª caixa
      focus: () => {
        const inputs = inputsRef.current.slice(0, length);
        const empty = inputs.findIndex((input) => input !== null && !input.value);
        inputs[empty === -1 ? 0 : empty]?.focus();
      },
    }),
    [length],
  );

  function commit(next: string[], focusIndex: number) {
    const wasComplete = isComplete(slots);
    const nextValue = fromSlots(next);
    onChange(nextValue);
    focusBox(focusIndex);
    // Só na passagem de incompleto para completo: trocar um dígito de um código já completo não reenvia
    if (!wasComplete && isComplete(next)) onComplete?.(nextValue);
  }

  function writeDigits(index: number, digits: string) {
    const { slots: next, lastIndex } = fillSlots(slots, index, digits);
    const empty = firstEmptyIndex(next);
    // Código completo: foco na última caixa escrita; senão, na próxima caixa
    commit(next, empty === -1 ? lastIndex : lastIndex + 1);
  }

  function handleChange(index: number, event: ChangeEvent<HTMLInputElement>) {
    const raw = event.target.value;
    if (raw === '') {
      const next = [...slots];
      next[index] = '';
      commit(next, index);
      return;
    }
    const digits = typedDigits(raw, slots[index]);
    // Só dígitos: letra ou símbolo não muda nada (a caixa controlada volta ao valor anterior)
    if (digits) writeDigits(index, digits);
  }

  function handlePaste(index: number, event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    // "123 456", "123-456": fica só o que é dígito
    const digits = onlyDigits(event.clipboardData.getData('text'));
    if (digits) writeDigits(index, digits);
  }

  function clearBox(index: number) {
    const next = [...slots];
    next[index] = '';
    commit(next, index);
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    switch (event.key) {
      case 'Backspace':
        event.preventDefault();
        // Caixa com dígito: apaga e fica; vazia: volta e apaga a anterior
        if (slots[index]) clearBox(index);
        else if (index > 0) clearBox(index - 1);
        break;
      case 'Delete':
        event.preventDefault();
        if (slots[index]) clearBox(index);
        break;
      case 'ArrowLeft':
        event.preventDefault();
        focusBox(index - 1);
        break;
      case 'ArrowRight':
        event.preventDefault();
        focusBox(index + 1);
        break;
      case 'Home':
        event.preventDefault();
        focusBox(0);
        break;
      case 'End':
        event.preventDefault();
        focusBox(length - 1);
        break;
      default:
        break;
    }
  }

  // Digitar por cima substitui o dígito da caixa
  function handleFocus(event: FocusEvent<HTMLInputElement>) {
    event.target.select();
  }

  function handleGroupBlur(event: FocusEvent<HTMLFieldSetElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) onBlur?.();
  }

  return (
    <fieldset className={styles.field} aria-describedby={describedBy} onBlur={handleGroupBlur}>
      <legend id={legendId} className={styles.label}>
        {label}
      </legend>
      <div className={styles.boxes}>
        {slots.map((digit, index) => (
          <input
            // As caixas são posições fixas: o índice é a identidade
            key={index}
            ref={(element) => {
              inputsRef.current[index] = element;
            }}
            name={index === 0 ? name : undefined}
            className={`${styles.box} ${error ? styles.invalid : ''}`}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            autoCorrect="off"
            spellCheck={false}
            autoFocus={autoFocus && index === 0}
            aria-label={`Dígito ${index + 1} de ${length}`}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            value={digit}
            onChange={(event) => handleChange(index, event)}
            onPaste={(event) => handlePaste(index, event)}
            onKeyDown={(event) => handleKeyDown(index, event)}
            onFocus={handleFocus}
          />
        ))}
      </div>
      {hint ? (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className={styles.error}>
          <AlertCircleIcon />
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

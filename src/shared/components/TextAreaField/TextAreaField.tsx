import { useId, type Ref, type TextareaHTMLAttributes } from 'react';

import styles from './TextAreaField.module.css';

export type TextAreaFieldProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  error?: string;
  hint?: string;
  // Dica no estilo de erro (ex.: contador acima do limite); o texto da dica já diz o estado
  isHintError?: boolean;
  // Contador ("120/500") ao lado da dica, também ligado por aria-describedby
  counter?: string;
  ref?: Ref<HTMLTextAreaElement>;
};

// Mesma API do TextField, para <textarea>: label visível, dica e erro ligados por aria-describedby
export function TextAreaField({ label, error, hint, isHintError = false, counter, id, ref, ...rest }: TextAreaFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hintId = `${fieldId}-hint`;
  const counterId = `${fieldId}-counter`;
  const errorId = `${fieldId}-error`;
  const describedBy = [hint ? hintId : null, counter ? counterId : null, error ? errorId : null].filter(Boolean).join(' ');
  const hintElement = hint ? (
    <p id={hintId} className={isHintError ? `${styles.hint} ${styles.hintError}` : styles.hint}>
      {hint}
    </p>
  ) : null;

  return (
    <div className={styles.field}>
      <label htmlFor={fieldId} className={styles.label}>
        {label}
      </label>
      <textarea
        {...rest}
        ref={ref}
        id={fieldId}
        className={styles.textarea}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
      />
      {counter ? (
        <div className={styles.meta}>
          {hintElement}
          <p id={counterId} className={styles.counter}>
            {counter}
          </p>
        </div>
      ) : (
        hintElement
      )}
      {error ? (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

import { useId, type Ref, type TextareaHTMLAttributes } from 'react';

import styles from './TextAreaField.module.css';

export type TextAreaFieldProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  error?: string;
  hint?: string;
  // Dica no estilo de erro (ex.: contador acima do limite); o texto da dica já diz o estado
  isHintError?: boolean;
  ref?: Ref<HTMLTextAreaElement>;
};

// Mesma API do TextField, para <textarea>: label visível, dica e erro ligados por aria-describedby
export function TextAreaField({ label, error, hint, isHintError = false, id, ref, ...rest }: TextAreaFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const hintId = `${fieldId}-hint`;
  const errorId = `${fieldId}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ');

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
      {hint ? (
        <p id={hintId} className={isHintError ? `${styles.hint} ${styles.hintError}` : styles.hint}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

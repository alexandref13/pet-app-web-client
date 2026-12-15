import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from 'react';

import { AlertCircleIcon } from '@/shared/components/Icon/icons';

import styles from './TextField.module.css';

export type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  hint?: string;
  // Ícone decorativo antes do texto, dentro da caixa (aria-hidden; ex.: envelope do e-mail)
  icon?: ReactNode;
  // Elemento no fim da caixa (ex.: botão "Mostrar senha")
  accessory?: ReactNode;
  ref?: Ref<HTMLInputElement>;
};

// Campo de texto acessível: label visível, erro/dica ligados por aria-describedby. Design v1: .input (borda forte de
// 1,5 px, raio md), foco com borda laranja + anel global, erro com borda de erro e ícone na mensagem.
export function TextField({ label, error, hint, icon, accessory, id, ref, ...rest }: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ');

  return (
    <div className={styles.field}>
      <label htmlFor={inputId} className={styles.label}>
        {label}
      </label>
      <div className={`${styles.control} ${error ? styles.invalid : ''}`}>
        {icon ? (
          <span className={styles.icon} aria-hidden="true">
            {icon}
          </span>
        ) : null}
        <input
          {...rest}
          ref={ref}
          id={inputId}
          className={styles.input}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
        />
        {accessory}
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
    </div>
  );
}

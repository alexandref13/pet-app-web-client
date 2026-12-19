import { useId, type InputHTMLAttributes, type Ref } from 'react';

import styles from './CheckboxField.module.css';

export type CheckboxFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label: string;
  // Texto de apoio abaixo, ligado por aria-describedby
  hint?: string;
  ref?: Ref<HTMLInputElement>;
};

// Caixa de seleção nativa com o rótulo dentro do <label> (alvo de 44 px na linha toda). Usada em "Usar como endereço
// padrão" (WC-009) e "Adicionar endereço" do cadastro (WC-011).
export function CheckboxField({ label, hint, id, ref, ...rest }: CheckboxFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = `${inputId}-hint`;

  return (
    <div className={styles.field}>
      <label className={styles.checkbox}>
        <input
          {...rest}
          ref={ref}
          id={inputId}
          type="checkbox"
          className={styles.input}
          aria-describedby={hint ? hintId : undefined}
        />
        {label}
      </label>
      {hint ? (
        <p id={hintId} className={styles.hint}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

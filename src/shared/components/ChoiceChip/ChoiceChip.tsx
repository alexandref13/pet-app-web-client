import type { ReactNode, Ref } from 'react';

import styles from './ChoiceChip.module.css';

// O que um grupo de rádios expõe à página: foco no marcado, ou no primeiro habilitado
export type ChoiceGroupHandle = { focus: () => void };

type ChoiceChipProps = {
  name: string;
  value: string;
  checked: boolean;
  onChange: (value: string) => void;
  disabled?: boolean;
  // Nome acessível completo quando o texto visível é curto ("sábado, 5 de dezembro, 3 horários")
  accessibleLabel?: string;
  describedBy?: string;
  invalid?: boolean;
  inputRef?: Ref<HTMLInputElement>;
  children: ReactNode;
};

// Chip de escolha única (design v1 .day/.slot): rádio nativo escondido + face visível. Setas trocam a opção e Tab
// entra no marcado, como no navegador; alvo de 44 px; marcado = fundo laranja claro + borda (não só cor: peso e
// borda mais grossa). Desabilitado continua no DOM (o leitor de tela anuncia "indisponível").
export function ChoiceChip({
  name,
  value,
  checked,
  onChange,
  disabled = false,
  accessibleLabel,
  describedBy,
  invalid = false,
  inputRef,
  children,
}: ChoiceChipProps) {
  return (
    <label className={styles.chip}>
      <input
        ref={inputRef}
        className={styles.input}
        type="radio"
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        aria-label={accessibleLabel}
        aria-describedby={describedBy}
        aria-invalid={invalid ? true : undefined}
        onChange={() => onChange(value)}
      />
      <span className={styles.face}>{children}</span>
    </label>
  );
}

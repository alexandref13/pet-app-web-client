import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';

import styles from './Button.module.css';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'quiet';

export type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  label: string;
  variant?: ButtonVariant;
  isLoading?: boolean;
  // Ícone decorativo antes do texto (aria-hidden: o nome do botão continua sendo o label)
  icon?: ReactNode;
  // Ícone decorativo depois do texto (ex.: a seta do "Continuar")
  trailingIcon?: ReactNode;
  // Classe do <span> do texto (ex.: a global visually-hidden, ou o balão de dica do menu recolhido)
  labelClassName?: string;
  // Complemento só para o leitor de tela (ex.: "Confirmar" + "agendamento"): o nome acessível contém o texto visível
  // (WCAG 2.5.3). O espaço fica fora do span (o visually-hidden apara o espaço inicial)
  labelSuffix?: string;
  ref?: Ref<HTMLButtonElement>;
};

export function Button({
  label,
  variant = 'primary',
  isLoading = false,
  icon,
  trailingIcon,
  labelClassName,
  labelSuffix,
  disabled,
  type = 'button',
  'aria-busy': ariaBusy,
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || isLoading;
  // aria-busy também vale sem isLoading: ocupado sem desabilitar (com aria-disabled), para o foco não sair do botão
  return (
    <button
      {...rest}
      type={type}
      className={`${styles.button} ${styles[variant]}`}
      disabled={isDisabled}
      aria-busy={isLoading || ariaBusy || undefined}
    >
      {isLoading ? <span className={styles.spinner} aria-hidden="true" /> : null}
      {icon && !isLoading ? (
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span className={labelClassName}>
        {label}
        {labelSuffix ? (
          <>
            {' '}
            <span className="visually-hidden">{labelSuffix}</span>
          </>
        ) : null}
      </span>
      {trailingIcon ? (
        <span className={styles.icon} aria-hidden="true">
          {trailingIcon}
        </span>
      ) : null}
    </button>
  );
}

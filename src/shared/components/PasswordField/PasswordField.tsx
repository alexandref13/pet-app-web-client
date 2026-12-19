import { useId, useState } from 'react';

import { EyeIcon, EyeOffIcon, LockIcon } from '@/shared/components/Icon/icons';
import { TextField, type TextFieldProps } from '@/shared/components/TextField/TextField';

import styles from './PasswordField.module.css';

export const SHOW_PASSWORD_LABEL = 'Mostrar senha';

export type PasswordFieldProps = Omit<TextFieldProps, 'type' | 'accessory' | 'icon'>;

// Senha com cadeado e o olho "Mostrar senha" dentro da caixa (design v1 · 01 Entrar). O nome do botão não muda:
// o estado vai em aria-pressed (botão alternável ligado ao input); o ícone troca entre olho e olho riscado.
export function PasswordField({ id, ...rest }: PasswordFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [isVisible, setIsVisible] = useState(false);
  return (
    <TextField
      {...rest}
      id={inputId}
      type={isVisible ? 'text' : 'password'}
      icon={<LockIcon />}
      accessory={
        <button
          type="button"
          className={styles.toggle}
          aria-label={SHOW_PASSWORD_LABEL}
          aria-pressed={isVisible}
          aria-controls={inputId}
          onClick={() => setIsVisible((current) => !current)}
        >
          {isVisible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      }
    />
  );
}

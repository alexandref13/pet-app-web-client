import { useId, useState } from 'react';

import { Button } from '@/shared/components/Button/Button';
import { TextField, type TextFieldProps } from '@/shared/components/TextField/TextField';

export type PasswordFieldProps = Omit<TextFieldProps, 'type' | 'accessory'>;

// Senha com "Mostrar senha" (botão alternável ligado ao input)
export function PasswordField({ id, ...rest }: PasswordFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [isVisible, setIsVisible] = useState(false);
  return (
    <TextField
      {...rest}
      id={inputId}
      type={isVisible ? 'text' : 'password'}
      accessory={
        <Button
          label="Mostrar senha"
          variant="secondary"
          aria-pressed={isVisible}
          aria-controls={inputId}
          onClick={() => setIsVisible((current) => !current)}
        />
      }
    />
  );
}

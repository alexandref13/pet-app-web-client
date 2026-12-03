import type { ChangeEvent } from 'react';

import { TextField, type TextFieldProps } from '@/shared/components/TextField/TextField';
import { maskPhone, normalizePhoneInput } from '@/shared/utils/phone';

export type PhoneFieldProps = Omit<TextFieldProps, 'type' | 'inputMode'>;

// Telefone com máscara "(11) 98765-4321". O texto é normalizado (inclui +55 colado) e mascarado no próprio
// input antes de chegar ao onChange do RHF, como no MoneyField; o cursor fica no fim.
export function PhoneField({ onChange, ...rest }: PhoneFieldProps) {
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const masked = maskPhone(normalizePhoneInput(input.value));
    if (input.value !== masked) {
      input.value = masked;
      input.setSelectionRange(masked.length, masked.length);
    }
    onChange?.(event);
  }

  return <TextField {...rest} type="tel" inputMode="tel" autoComplete="off" onChange={handleChange} />;
}

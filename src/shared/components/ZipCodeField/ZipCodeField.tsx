import type { ChangeEvent } from 'react';

import { TextField, type TextFieldProps } from '@/shared/components/TextField/TextField';
import { maskZipCode, normalizeZipCodeInput } from '@/shared/utils/zip-code';

export type ZipCodeFieldProps = Omit<TextFieldProps, 'type' | 'inputMode' | 'autoComplete' | 'placeholder'>;

// CEP com máscara "00000-000" (cópia do dashboard, ../web store-profile). O texto é normalizado e mascarado no
// próprio input antes de chegar ao onChange do RHF (mesma técnica do PhoneField); o cursor fica no fim.
// Sem maxLength (diferente do dashboard): colar "01.310-100" passaria do limite e seria cortado antes da máscara; a
// máscara já limita a 8 dígitos. Sem busca de endereço pelo CEP (WC-009, A2).
export function ZipCodeField({ onChange, ...rest }: ZipCodeFieldProps) {
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const masked = maskZipCode(normalizeZipCodeInput(input.value));
    if (input.value !== masked) {
      input.value = masked;
      input.setSelectionRange(masked.length, masked.length);
    }
    onChange?.(event);
  }

  return (
    <TextField
      {...rest}
      type="text"
      inputMode="numeric"
      autoComplete="postal-code"
      placeholder="00000-000"
      onChange={handleChange}
    />
  );
}

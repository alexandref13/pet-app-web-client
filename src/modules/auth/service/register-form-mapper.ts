import { onlyDigits } from '@/shared/utils/phone';

import type { RegisterInput } from '../data/models/register-input';

// Nomes seguem snakeToCamel dos `field` do backend (birth_date → birthDate). Endereço opcional do cadastro
// fica para a task de conta/endereços (ver tasks/BACKLOG.md): aqui sempre vai null.
export type RegisterFormValues = {
  name: string;
  email: string;
  // Com máscara na tela; vai só com dígitos
  phone: string;
  password: string;
  passwordConfirmation: string;
  // "AAAA-MM-DD" ou vazio
  birthDate: string;
};

export const emptyRegisterValues: RegisterFormValues = {
  name: '',
  email: '',
  phone: '',
  password: '',
  passwordConfirmation: '',
  birthDate: '',
};

// A senha vai exatamente como digitada (sem trim)
export function toRegisterInput(values: RegisterFormValues): RegisterInput {
  const birthDate = values.birthDate.trim();
  return {
    name: values.name.trim(),
    email: values.email.trim(),
    phone: onlyDigits(values.phone),
    password: values.password,
    birthDate: birthDate || null,
    address: null,
  };
}

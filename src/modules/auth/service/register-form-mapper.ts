import type { UseFormRegisterReturn } from 'react-hook-form';

import {
  EMPTY_ADDRESS_FIELDS_VALUES,
  toAddress,
  type AddressFieldName,
  type AddressFieldsValues,
} from '@/shared/utils/address-fields';
import { onlyDigits } from '@/shared/utils/phone';

import type { RegisterInput } from '../data/models/register-input';

// Nomes seguem snakeToCamelPath dos `field` do backend (birth_date → birthDate, address.zip_code → address.zipCode)
export type RegisterFormValues = {
  name: string;
  email: string;
  // Com máscara na tela; vai só com dígitos
  phone: string;
  password: string;
  passwordConfirmation: string;
  // "AAAA-MM-DD" ou vazio
  birthDate: string;
  // "Adicionar endereço" (WC-011, switch hasAddress do mobile)
  hasAddress: boolean;
  // Mantido ao desligar (religar mostra o que foi digitado), mas só vai com hasAddress
  address: AddressFieldsValues;
};

// Campos registrados no RHF, como o formulário os recebe (o endereço agrupado, como nos valores)
export type RegisterFormFields = Record<Exclude<keyof RegisterFormValues, 'address'>, UseFormRegisterReturn> & {
  address: Record<AddressFieldName, UseFormRegisterReturn>;
};

export const emptyRegisterValues: RegisterFormValues = {
  name: '',
  email: '',
  phone: '',
  password: '',
  passwordConfirmation: '',
  birthDate: '',
  hasAddress: false,
  address: EMPTY_ADDRESS_FIELDS_VALUES,
};

// A senha vai exatamente como digitada (sem trim); sem "Adicionar endereço", address: null (como o mobile)
export function toRegisterInput(values: RegisterFormValues): RegisterInput {
  const birthDate = values.birthDate.trim();
  return {
    name: values.name.trim(),
    email: values.email.trim(),
    phone: onlyDigits(values.phone),
    password: values.password,
    birthDate: birthDate || null,
    address: values.hasAddress ? toAddress(values.address) : null,
  };
}

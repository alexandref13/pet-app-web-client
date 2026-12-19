import type { Address } from '@/data/models/user';

import { onlyDigits } from './phone';

// Os 7 campos do endereço comuns ao cadastro (WC-011) e a "Endereços" da Conta (WC-009), na ordem da tela e do mobile
// (MOB-003 AddressFields): CEP, Rua, Número, Complemento, Bairro, Cidade, Estado.
export const ADDRESS_FIELD_NAMES = ['zipCode', 'street', 'number', 'complement', 'neighborhood', 'city', 'state'] as const;

export type AddressFieldName = (typeof ADDRESS_FIELD_NAMES)[number];

// CEP com máscara "00000-000" na tela; complemento em branco = sem complemento
export type AddressFieldsValues = Record<AddressFieldName, string>;

export const EMPTY_ADDRESS_FIELDS_VALUES: AddressFieldsValues = {
  zipCode: '',
  street: '',
  number: '',
  complement: '',
  neighborhood: '',
  city: '',
  state: '',
};

// CEP só dígitos, textos aparados, complemento em branco vira null (contrato de users.md e addresses.md)
export function toAddress(values: AddressFieldsValues): Address {
  const complement = values.complement.trim();
  return {
    zipCode: onlyDigits(values.zipCode),
    street: values.street.trim(),
    number: values.number.trim(),
    complement: complement || null,
    neighborhood: values.neighborhood.trim(),
    city: values.city.trim(),
    state: values.state,
  };
}

import { formatZipCode } from '@/shared/utils/zip-code';
import { onlyDigits } from '@/shared/utils/phone';

import type { AddressInput, UserAddress } from '../data/models/address';

export type AddressFormValues = {
  label: string;
  // Com máscara "00000-000" na tela; vai só com dígitos
  zipCode: string;
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
  isDefault: boolean;
};

export type AddressFormMode = 'create' | 'edit';

// 422 que vão para os campos, na ordem da tela
export const ADDRESS_FORM_FIELDS = [
  'label',
  'zipCode',
  'street',
  'number',
  'complement',
  'neighborhood',
  'city',
  'state',
] as const;

export const EMPTY_ADDRESS_FORM_VALUES: AddressFormValues = {
  label: '',
  zipCode: '',
  street: '',
  number: '',
  complement: '',
  neighborhood: '',
  city: '',
  state: '',
  isDefault: false,
};

export function toAddressFormValues(address: UserAddress): AddressFormValues {
  return {
    label: address.label ?? '',
    zipCode: formatZipCode(address.zipCode),
    street: address.street,
    number: address.number,
    complement: address.complement ?? '',
    neighborhood: address.neighborhood,
    city: address.city,
    state: address.state,
    isDefault: address.isDefault,
  };
}

function trimmedOrNull(value: string): string | null {
  const text = value.trim();
  return text ? text : null;
}

// CEP só dígitos; apelido/complemento em branco = null; isDefault só no cadastro
export function toAddressInput(values: AddressFormValues, mode: AddressFormMode): AddressInput {
  return {
    label: trimmedOrNull(values.label),
    zipCode: onlyDigits(values.zipCode),
    street: values.street.trim(),
    number: values.number.trim(),
    complement: trimmedOrNull(values.complement),
    neighborhood: values.neighborhood.trim(),
    city: values.city.trim(),
    state: values.state,
    ...(mode === 'create' ? { isDefault: values.isDefault } : {}),
  };
}

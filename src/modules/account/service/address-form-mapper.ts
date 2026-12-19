import { EMPTY_ADDRESS_FIELDS_VALUES, toAddress, type AddressFieldsValues } from '@/shared/utils/address-fields';
import { formatZipCode } from '@/shared/utils/zip-code';

import type { AddressInput, UserAddress } from '../data/models/address';

// Os 7 campos comuns (CEP com máscara na tela, vai só com dígitos) + apelido e "usar como padrão"
export type AddressFormValues = AddressFieldsValues & {
  label: string;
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
  ...EMPTY_ADDRESS_FIELDS_VALUES,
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
    ...toAddress(values),
    ...(mode === 'create' ? { isDefault: values.isDefault } : {}),
  };
}

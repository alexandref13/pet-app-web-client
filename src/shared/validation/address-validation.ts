import type { AddressFieldName } from '@/shared/utils/address-fields';
import { isBrazilianState } from '@/shared/utils/brazilian-states';
import { onlyDigits } from '@/shared/utils/phone';
import { ZIP_CODE_DIGITS } from '@/shared/utils/zip-code';

import type { ValidationResult } from './person-validation';

// Regras de endereço do backend (cadastro e /me/addresses: ../backend/docs/api/addresses.md), portadas do mobile
// (mobile/src/shared/validation/address-validation.ts). Os textos são os mesmos do 422 do servidor.
const STREET_MAX = 150;
const NUMBER_MAX = 20;
const COMPLEMENT_MAX = 100;
const NEIGHBORHOOD_MAX = 100;
const CITY_MAX = 100;
export const ADDRESS_LABEL_MAX = 40;

function requiredWithMax(value: string, max: number, requiredMessage: string, maxMessage: string): ValidationResult {
  const text = value.trim();
  if (!text) return requiredMessage;
  return text.length > max ? maxMessage : true;
}

export function validateZipCode(value: string): ValidationResult {
  if (!value.trim()) return 'Informe o CEP.';
  return onlyDigits(value).length === ZIP_CODE_DIGITS ? true : 'Informe o CEP com 8 dígitos.';
}

export function validateStreet(value: string): ValidationResult {
  return requiredWithMax(value, STREET_MAX, 'Informe a rua.', 'A rua deve ter até 150 caracteres.');
}

export function validateAddressNumber(value: string): ValidationResult {
  return requiredWithMax(value, NUMBER_MAX, 'Informe o número.', 'O número deve ter até 20 caracteres.');
}

export function validateComplement(value: string): ValidationResult {
  return value.trim().length > COMPLEMENT_MAX ? 'O complemento deve ter até 100 caracteres.' : true;
}

export function validateNeighborhood(value: string): ValidationResult {
  return requiredWithMax(value, NEIGHBORHOOD_MAX, 'Informe o bairro.', 'O bairro deve ter até 100 caracteres.');
}

export function validateCity(value: string): ValidationResult {
  return requiredWithMax(value, CITY_MAX, 'Informe a cidade.', 'A cidade deve ter até 100 caracteres.');
}

export function validateState(value: string): ValidationResult {
  return isBrazilianState(value) ? true : 'Informe o estado (UF).';
}

// Apelido opcional ("Casa", "Trabalho")
export function validateAddressLabel(value: string): ValidationResult {
  return value.trim().length > ADDRESS_LABEL_MAX ? 'O apelido deve ter até 40 caracteres.' : true;
}

// Regra de cada um dos 7 campos comuns (cadastro e Conta), pelo nome do campo
export const ADDRESS_FIELD_VALIDATORS: Record<AddressFieldName, (value: string) => ValidationResult> = {
  zipCode: validateZipCode,
  street: validateStreet,
  number: validateAddressNumber,
  complement: validateComplement,
  neighborhood: validateNeighborhood,
  city: validateCity,
  state: validateState,
};

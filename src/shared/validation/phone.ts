import { onlyDigits } from '@/shared/utils/phone';

// Mesma regra do telefone do usuário (API-014): DDD [1-9]{2} + celular 9XXXXXXXX ou fixo [2-5]XXXXXXX
export const PHONE_PATTERN = /^[1-9]{2}(9[0-9]{8}|[2-5][0-9]{7})$/;

export const PHONE_REQUIRED_MESSAGE = 'Informe o telefone.';
export const PHONE_INVALID_MESSAGE = 'Informe um telefone válido com DDD.';

type ValidationResult = true | string;

export function validateRequiredPhone(value: string): ValidationResult {
  const digits = onlyDigits(value);
  if (!digits) return PHONE_REQUIRED_MESSAGE;
  return PHONE_PATTERN.test(digits) ? true : PHONE_INVALID_MESSAGE;
}

// Em branco é válido (vira null no envio)
export function validateOptionalPhone(value: string): ValidationResult {
  const digits = onlyDigits(value);
  if (!digits) return true;
  return PHONE_PATTERN.test(digits) ? true : PHONE_INVALID_MESSAGE;
}

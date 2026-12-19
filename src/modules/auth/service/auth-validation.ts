import { PASSWORD_MAX, PASSWORD_MIN, type ValidationResult } from '@/shared/validation/person-validation';

export { validateRequiredPhone as validatePhone } from '@/shared/validation/phone';
// Regras de pessoa e de senha nova ficam em shared (também usadas pela conta, WC-009); reexportadas para o auth
export {
  CURRENT_PASSWORD_REQUIRED,
  PASSWORD_MAX,
  PASSWORD_MIN,
  validateBirthDate,
  validateCurrentPassword,
  validateName,
  validateNewPassword,
  validateNewPasswordConfirmation,
  type ValidationResult,
} from '@/shared/validation/person-validation';

// Regras portadas do app mobile (mobile/src/modules/auth/service/auth-validation.ts e shared/validation),
// iguais às do backend (../backend/docs/api/auth.md e users.md)
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const EMAIL_MAX = 255;
const VERIFICATION_CODE_PATTERN = /^[0-9]{6}$/;

export function validateEmail(value: string): ValidationResult {
  const email = value.trim();
  if (email === '') return 'Informe o e-mail.';
  return EMAIL_PATTERN.test(email) || 'Informe um e-mail válido.';
}

// A senha nunca é aparada: espaços fazem parte dela
export function validateLoginPassword(value: string): ValidationResult {
  return value === '' ? 'Informe a senha.' : true;
}

export function validateRegisterEmail(value: string): ValidationResult {
  const result = validateEmail(value);
  if (result !== true) return result;
  return value.trim().length > EMAIL_MAX ? 'O e-mail deve ter até 255 caracteres.' : true;
}

export const SAME_EMAIL_MESSAGE = 'Informe um e-mail diferente do atual.';

// Troca de e-mail: mesmas regras do cadastro e diferente do atual (aparado, sem diferenciar maiúsculas)
export function validateNewEmail(value: string, currentEmail: string): ValidationResult {
  const result = validateRegisterEmail(value);
  if (result !== true) return result;
  return value.trim().toLowerCase() === currentEmail.trim().toLowerCase() ? SAME_EMAIL_MESSAGE : true;
}

// Comprimento bruto (nunca aparada)
export function validateRegisterPassword(value: string): ValidationResult {
  if (!value) return 'Informe a senha.';
  return value.length < PASSWORD_MIN || value.length > PASSWORD_MAX ? 'A senha deve ter entre 6 e 128 caracteres.' : true;
}

export function validatePasswordConfirmation(value: string, password: string): ValidationResult {
  if (!value) return 'Confirme a senha.';
  return value === password ? true : 'As senhas não conferem.';
}

// Endereço do cadastro (WC-011): os campos só valem com "Adicionar endereço" ligado (como o mobile)
export function validateWhenHasAddress(validate: (value: string) => ValidationResult) {
  return (value: string, form: { hasAddress: boolean }): ValidationResult => (form.hasAddress ? validate(value) : true);
}

// Remove qualquer espaço (código colado do e-mail como " 123 456"); zeros à esquerda ficam
export function normalizeCode(value: string): string {
  return value.replace(/\s/g, '');
}

// Código de 6 dígitos, validado já normalizado, como é enviado
export function validateVerificationCode(value: string): ValidationResult {
  const code = normalizeCode(value);
  if (!code) return 'Informe o código.';
  return VERIFICATION_CODE_PATTERN.test(code) ? true : 'O código deve ter 6 dígitos.';
}

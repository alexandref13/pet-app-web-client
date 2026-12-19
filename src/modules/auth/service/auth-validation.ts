import { isIsoDate } from '@/shared/utils/iso-date';

export { validateRequiredPhone as validatePhone } from '@/shared/validation/phone';

// Regras portadas do app mobile (mobile/src/modules/auth/service/auth-validation.ts e shared/validation),
// iguais às do backend (../backend/docs/api/auth.md e users.md)
export type ValidationResult = true | string;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMAIL_MAX = 255;
const NAME_MIN = 2;
const NAME_MAX = 100;
export const PASSWORD_MIN = 6;
export const PASSWORD_MAX = 128;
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

export function validateName(value: string): ValidationResult {
  const name = value.trim();
  if (!name) return 'Informe o nome.';
  return name.length < NAME_MIN || name.length > NAME_MAX ? 'O nome deve ter entre 2 e 100 caracteres.' : true;
}

export function validateRegisterEmail(value: string): ValidationResult {
  const result = validateEmail(value);
  if (result !== true) return result;
  return value.trim().length > EMAIL_MAX ? 'O e-mail deve ter até 255 caracteres.' : true;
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

// Redefinir senha: comprimento bruto (nunca aparada)
export function validateNewPassword(value: string): ValidationResult {
  if (!value) return 'Informe a nova senha.';
  return value.length < PASSWORD_MIN || value.length > PASSWORD_MAX ? 'A senha deve ter entre 6 e 128 caracteres.' : true;
}

export function validateNewPasswordConfirmation(value: string, newPassword: string): ValidationResult {
  if (!value) return 'Confirme a nova senha.';
  return value === newPassword ? true : 'As senhas não conferem.';
}

// Opcional; "AAAA-MM-DD" do <input type="date">. `today` (AAAA-MM-DD) é parâmetro para o teste ser determinístico
export function validateBirthDate(value: string, today: string): ValidationResult {
  if (!value.trim()) return true;
  if (!isIsoDate(value)) return 'Informe uma data válida.';
  return value >= today ? 'A data de nascimento deve estar no passado.' : true;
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

import { isIsoDate } from '@/shared/utils/iso-date';

// Regras de pessoa (nome, nascimento, senha nova) iguais às do backend (../backend/docs/api/users.md e auth.md),
// portadas do mobile (mobile/src/shared/validation/person-validation.ts). Usadas no cadastro, na redefinição de
// senha e na conta (WC-009).
export type ValidationResult = true | string;

const NAME_MIN = 2;
const NAME_MAX = 100;
export const PASSWORD_MIN = 6;
export const PASSWORD_MAX = 128;

export function validateName(value: string): ValidationResult {
  const name = value.trim();
  if (!name) return 'Informe o nome.';
  return name.length < NAME_MIN || name.length > NAME_MAX ? 'O nome deve ter entre 2 e 100 caracteres.' : true;
}

// Opcional; "AAAA-MM-DD" do <input type="date">. `today` (AAAA-MM-DD) é parâmetro para o teste ser determinístico
export function validateBirthDate(value: string, today: string): ValidationResult {
  if (!value.trim()) return true;
  if (!isIsoDate(value)) return 'Informe uma data válida.';
  return value >= today ? 'A data de nascimento deve estar no passado.' : true;
}

// Senha nova (redefinir ou alterar): comprimento bruto (nunca aparada)
export function validateNewPassword(value: string): ValidationResult {
  if (!value) return 'Informe a nova senha.';
  return value.length < PASSWORD_MIN || value.length > PASSWORD_MAX ? 'A senha deve ter entre 6 e 128 caracteres.' : true;
}

export const CURRENT_PASSWORD_REQUIRED = 'Informe a senha atual.';

// Senha atual (alterar senha, alterar e-mail): só exige preenchimento; nunca aparada (espaços fazem parte da senha)
export function validateCurrentPassword(value: string): ValidationResult {
  return value ? true : CURRENT_PASSWORD_REQUIRED;
}

export function validateNewPasswordConfirmation(value: string, newPassword: string): ValidationResult {
  if (!value) return 'Confirme a nova senha.';
  return value === newPassword ? true : 'As senhas não conferem.';
}

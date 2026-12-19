import type { User } from '@/data/models/user';
import { formatPhone, onlyDigits } from '@/shared/utils/phone';

import type { PasswordChangeInput, ProfileInput } from '../data/models/profile';

// Nomes = snakeToCamel dos `field` do backend (birth_date → birthDate)
export type ProfileFormValues = {
  name: string;
  // Com máscara na tela; vai só com dígitos
  phone: string;
  // "AAAA-MM-DD" ou vazio
  birthDate: string;
};

// 422 do PUT /me que vão para os campos, na ordem da tela (photo_image_id vai para o campo da foto, à parte)
export const PROFILE_FORM_FIELDS = ['name', 'phone', 'birthDate'] as const;

export type ChangePasswordFormValues = PasswordChangeInput;

// 422 do PUT /me/password que vão para os campos, na ordem da tela
export const CHANGE_PASSWORD_FIELDS = ['currentPassword', 'newPassword', 'newPasswordConfirmation'] as const;

export const EMPTY_CHANGE_PASSWORD_VALUES: ChangePasswordFormValues = {
  currentPassword: '',
  newPassword: '',
  newPasswordConfirmation: '',
};

export function toProfileFormValues(user: User): ProfileFormValues {
  return { name: user.name, phone: formatPhone(user.phone), birthDate: user.birthDate ?? '' };
}

// Nome aparado; telefone só dígitos (sempre enviado); data vazia = null (limpa no PUT)
export function toProfileInput(values: ProfileFormValues): ProfileInput {
  const birthDate = values.birthDate.trim();
  return { name: values.name.trim(), phone: onlyDigits(values.phone), birthDate: birthDate || null };
}

// Senhas exatamente como digitadas (nunca aparadas)
export function toPasswordChangeInput(values: ChangePasswordFormValues): PasswordChangeInput {
  return {
    currentPassword: values.currentPassword,
    newPassword: values.newPassword,
    newPasswordConfirmation: values.newPasswordConfirmation,
  };
}

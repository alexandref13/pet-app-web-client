import { toSessionTokens } from '@/data/repository/auth-repository';
import { sessionRepository } from '@/data/repository/session-repository';

import { passwordDatasource } from '../datasource/password-datasource';
import type { ChangePasswordRequestDto } from '../dtos/profile-dto';
import type { PasswordChangeInput } from '../models/profile';

// Senhas exatamente como digitadas (nunca aparadas)
export function toChangePasswordRequestDto(input: PasswordChangeInput): ChangePasswordRequestDto {
  return {
    current_password: input.currentPassword,
    new_password: input.newPassword,
    new_password_confirmation: input.newPasswordConfirmation,
  };
}

export const passwordRepository = {
  // O backend revoga todos os refresh tokens e devolve um par novo: a sessão passa a usá-lo aqui mesmo (sem sair,
  // sem splash). Devolve void: os tokens nunca chegam ao cache de mutations.
  async change(input: PasswordChangeInput): Promise<void> {
    const tokens = toSessionTokens(await passwordDatasource.change(toChangePasswordRequestDto(input)));
    await sessionRepository.startSession(tokens);
  },
};

import { useMutation } from '@tanstack/react-query';

import type { ConfirmPasswordResetInput } from '../models/password-reset';
import { authApiRepository } from '../repository/auth-api-repository';

export function useConfirmPasswordResetMutation() {
  return useMutation({
    // Carrega o reset_token e a senha nova: sai do cache de mutations assim que termina
    gcTime: 0,
    mutationFn: (input: ConfirmPasswordResetInput) => authApiRepository.confirmPasswordReset(input),
  });
}

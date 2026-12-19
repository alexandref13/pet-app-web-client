import { useMutation } from '@tanstack/react-query';

import type { VerificationCodeInput } from '../models/verification-code';
import { authApiRepository } from '../repository/auth-api-repository';

export function useVerifyResetCodeMutation() {
  return useMutation({
    // Carrega o código e devolve o reset_token: sai do cache de mutations assim que termina
    gcTime: 0,
    mutationFn: (input: VerificationCodeInput) => authApiRepository.verifyResetCode(input),
  });
}

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { meKeys } from '@/data/queries/me-keys';

import type { VerificationCodeInput } from '../models/verification-code';
import { authApiRepository } from '../repository/auth-api-repository';

export function useConfirmEmailMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    // Carrega o código: sai do cache de mutations assim que termina
    gcTime: 0,
    mutationFn: (input: VerificationCodeInput) => authApiRepository.confirmEmail(input),
    // email_verified mudou: o /me precisa ser buscado de novo
    onSuccess: () => queryClient.invalidateQueries({ queryKey: meKeys.all }),
  });
}

import { useMutation } from '@tanstack/react-query';

import { authApiRepository } from '../repository/auth-api-repository';

export function useRequestPasswordResetMutation() {
  return useMutation({
    // O controller chama reset() ao terminar: com gcTime 0 o pedido sai do cache de mutations logo em seguida
    gcTime: 0,
    mutationFn: (email: string) => authApiRepository.requestPasswordReset(email),
  });
}

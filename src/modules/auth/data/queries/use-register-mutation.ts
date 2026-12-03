import { useMutation } from '@tanstack/react-query';

import type { RegisterInput } from '../models/register-input';
import { authApiRepository } from '../repository/auth-api-repository';

export function useRegisterMutation() {
  return useMutation({
    // Carrega senha: sai do cache de mutations assim que termina
    gcTime: 0,
    mutationFn: (input: RegisterInput): Promise<void> => authApiRepository.register(input),
  });
}

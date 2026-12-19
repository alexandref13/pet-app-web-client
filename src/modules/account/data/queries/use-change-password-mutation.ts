import { useMutation } from '@tanstack/react-query';

import type { PasswordChangeInput } from '../models/profile';
import { passwordRepository } from '../repository/password-repository';

// gcTime: 0 — as senhas não ficam no cache de mutations (o controller ainda chama reset() no finally). O sucesso
// inicia a sessão nova no repositório; nada de token passa por aqui.
export function useChangePasswordMutation() {
  return useMutation({
    gcTime: 0,
    mutationFn: (input: PasswordChangeInput): Promise<void> => passwordRepository.change(input),
  });
}

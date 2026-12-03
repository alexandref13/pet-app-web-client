import { useMutation } from '@tanstack/react-query';

import { sessionRepository } from '@/data/repository/session-repository';

import type { LoginInput } from '../models/login-input';
import { authApiRepository } from '../repository/auth-api-repository';

// gcTime: 0 — a senha não fica no cache de mutations; o sucesso não navega (o status da sessão troca as rotas)
export function useLoginMutation() {
  return useMutation({
    gcTime: 0,
    mutationFn: async (input: LoginInput): Promise<void> => {
      const tokens = await authApiRepository.login(input);
      await sessionRepository.startSession(tokens);
    },
  });
}

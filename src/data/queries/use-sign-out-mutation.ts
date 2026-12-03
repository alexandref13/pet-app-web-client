import { useMutation } from '@tanstack/react-query';

import type { SessionEndReason } from '@/data/models/session-end-reason';
import { sessionRepository } from '@/data/repository/session-repository';

// Encerra a sessão (local primeiro, logout no servidor em melhor esforço); nunca falha.
// beforeSignOut roda antes (o token some assim que a sessão limpa a memória) e seus erros são ignorados.
export function useSignOutMutation(beforeSignOut?: (reason: SessionEndReason | null) => Promise<void>) {
  return useMutation({
    mutationFn: async (reason: SessionEndReason | null): Promise<void> => {
      await beforeSignOut?.(reason).catch(() => undefined);
      await sessionRepository.signOut(reason);
    },
  });
}

import { hashKey, type QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import type { User } from '@/data/models/user';
import { meKeys } from '@/data/queries/me-keys';
import { useBookingDraftStore } from '@/store/use-booking-draft-store';
import { useSessionStore } from '@/store/use-session-store';

// Limpa o cache privado e o rascunho do agendamento (memória e sessionStorage) quando a sessão deixa de estar
// autenticada. O rascunho também sai quando a aba abre sem sessão (recarga depois do fim da sessão) e fica preso ao
// dono: o /me de outro usuário na mesma aba apaga as escolhas do anterior.
export function useClearCacheOnSessionEnd(queryClient: QueryClient): void {
  useEffect(
    () =>
      useSessionStore.subscribe((state, prev) => {
        if (state.status !== 'unauthenticated' || prev.status === 'unauthenticated') return;
        if (prev.status === 'authenticated') queryClient.clear();
        useBookingDraftStore.getState().reset();
      }),
    [queryClient],
  );

  useEffect(() => {
    const meHash = hashKey(meKeys.detail());
    const claim = (user: User | undefined) => {
      if (user) useBookingDraftStore.getState().claimOwner(user.id);
    };
    claim(queryClient.getQueryData<User>(meKeys.detail()));
    return queryClient.getQueryCache().subscribe((event) => {
      if (event.type === 'updated' && event.action.type === 'success' && event.query.queryHash === meHash) {
        claim(event.query.state.data as User | undefined);
      }
    });
  }, [queryClient]);
}

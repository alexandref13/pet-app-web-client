import type { QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { useSessionStore } from '@/store/use-session-store';

// Limpa o cache privado quando a sessão deixa de estar autenticada
export function useClearCacheOnSessionEnd(queryClient: QueryClient): void {
  useEffect(
    () =>
      useSessionStore.subscribe((state, prev) => {
        if (prev.status !== 'authenticated' || state.status === 'authenticated') return;
        queryClient.clear();
      }),
    [queryClient],
  );
}

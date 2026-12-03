import type { MockInstance } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';

import { useClearCacheOnSessionEnd } from '@/app/use-clear-cache-on-session-end';
import { initialSessionState, useSessionStore } from '@/store/use-session-store';

describe('useClearCacheOnSessionEnd', () => {
  let queryClient: QueryClient;
  let clearSpy: MockInstance;

  beforeEach(() => {
    useSessionStore.setState(initialSessionState);
    queryClient = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
    clearSpy = vi.spyOn(queryClient, 'clear');
  });

  it('deve limpar o cache quando a sessao autenticada termina', async () => {
    useSessionStore.getState().setSession('a');
    await renderHook(() => useClearCacheOnSessionEnd(queryClient));

    await act(async () => useSessionStore.getState().clearSession());

    expect(clearSpy).toHaveBeenCalledTimes(1);
  });

  it('nao deve limpar em unknown para unauthenticated nem unknown para authenticated', async () => {
    await renderHook(() => useClearCacheOnSessionEnd(queryClient));

    await act(async () => useSessionStore.getState().clearSession());
    await act(async () => useSessionStore.setState(initialSessionState));
    await act(async () => useSessionStore.getState().setSession('a'));

    expect(clearSpy).not.toHaveBeenCalled();
  });

  it('deve parar de ouvir ao desmontar', async () => {
    useSessionStore.getState().setSession('a');
    const { unmount } = await renderHook(() => useClearCacheOnSessionEnd(queryClient));
    await unmount();

    await act(async () => useSessionStore.getState().clearSession());

    expect(clearSpy).not.toHaveBeenCalled();
  });
});

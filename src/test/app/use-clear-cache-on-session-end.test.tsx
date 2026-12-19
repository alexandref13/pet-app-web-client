import type { MockInstance } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';

import { useClearCacheOnSessionEnd } from '@/app/use-clear-cache-on-session-end';
import { meKeys } from '@/data/queries/me-keys';
import { BOOKING_DRAFT_STORAGE_KEY, useBookingDraftStore } from '@/store/use-booking-draft-store';
import { initialSessionState, useSessionStore } from '@/store/use-session-store';
import { customerUser } from '@/test/support/session';

const STORE_ID = '5e110000-0000-4000-8000-000000000001';
const SERVICE_ID = 'c4a10000-0000-4000-8000-000000000001';
const PET_ID = '3f2b8c1e-7d4a-4b9e-9c51-0a6d2e8f4b17';
const draftStore = () => useBookingDraftStore.getState();

// Rascunho com o pet escolhido e dono conhecido (gravado no sessionStorage)
function startDraft(ownerId = customerUser.id) {
  draftStore().claimOwner(ownerId);
  draftStore().start(STORE_ID, SERVICE_ID);
  draftStore().selectPet(PET_ID);
  draftStore().setNote('Pelo curto');
}

describe('useClearCacheOnSessionEnd', () => {
  let queryClient: QueryClient;
  let clearSpy: MockInstance;

  beforeEach(() => {
    useSessionStore.setState(initialSessionState);
    queryClient = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
    draftStore().reset();
    clearSpy = vi.spyOn(queryClient, 'clear');
  });

  it('deve limpar o cache quando a sessao autenticada termina', async () => {
    useSessionStore.getState().setSession('a');
    await renderHook(() => useClearCacheOnSessionEnd(queryClient));

    await act(async () => useSessionStore.getState().clearSession());

    expect(clearSpy).toHaveBeenCalledTimes(1);
  });

  it('deve apagar o rascunho do agendamento (memoria e sessionStorage) quando a sessao termina', async () => {
    useSessionStore.getState().setSession('a');
    startDraft();
    expect(window.sessionStorage.getItem(BOOKING_DRAFT_STORAGE_KEY)).not.toBeNull();
    await renderHook(() => useClearCacheOnSessionEnd(queryClient));

    await act(async () => useSessionStore.getState().clearSession());

    expect(useBookingDraftStore.getState().draft).toBeNull();
    expect(window.sessionStorage.getItem(BOOKING_DRAFT_STORAGE_KEY)).toBeNull();
  });

  it('nao deve limpar o cache em unknown para unauthenticated nem unknown para authenticated', async () => {
    await renderHook(() => useClearCacheOnSessionEnd(queryClient));

    await act(async () => useSessionStore.getState().clearSession());
    await act(async () => useSessionStore.setState(initialSessionState));
    await act(async () => useSessionStore.getState().setSession('a'));

    expect(clearSpy).not.toHaveBeenCalled();
  });

  it('aba que abre sem sessao (unknown para unauthenticated) apaga o rascunho guardado', async () => {
    startDraft();
    await renderHook(() => useClearCacheOnSessionEnd(queryClient));

    await act(async () => useSessionStore.getState().clearSession());

    expect(draftStore().draft).toBeNull();
    expect(window.sessionStorage.getItem(BOOKING_DRAFT_STORAGE_KEY)).toBeNull();
  });

  it('aba que abre com sessao (unknown para authenticated) mantem o rascunho', async () => {
    startDraft();
    await renderHook(() => useClearCacheOnSessionEnd(queryClient));

    await act(async () => useSessionStore.getState().setSession('a'));

    expect(draftStore().draft?.petId).toBe(PET_ID);
  });

  it('o /me do mesmo dono mantem o rascunho; o de outro usuario apaga as escolhas (e a observacao)', async () => {
    startDraft();
    await renderHook(() => useClearCacheOnSessionEnd(queryClient));

    await act(async () => queryClient.setQueryData(meKeys.detail(), customerUser));
    expect(draftStore().draft?.petId).toBe(PET_ID);

    await act(async () => queryClient.setQueryData(meKeys.detail(), { ...customerUser, id: 'user-2' }));

    expect(draftStore().draft).toEqual({
      storeId: STORE_ID,
      serviceId: SERVICE_ID,
      petId: null,
      professional: null,
      date: null,
      slot: null,
      note: '',
    });
    expect(draftStore().ownerId).toBe('user-2');
    expect(JSON.parse(window.sessionStorage.getItem(BOOKING_DRAFT_STORAGE_KEY) ?? 'null')).toMatchObject({ ownerId: 'user-2' });
  });

  it('/me ja no cache ao montar tambem confere o dono', async () => {
    startDraft('user-2');
    queryClient.setQueryData(meKeys.detail(), customerUser);

    await renderHook(() => useClearCacheOnSessionEnd(queryClient));

    expect(draftStore().draft?.petId).toBeNull();
    expect(draftStore().ownerId).toBe(customerUser.id);
  });

  it('deve parar de ouvir ao desmontar', async () => {
    useSessionStore.getState().setSession('a');
    const { unmount } = await renderHook(() => useClearCacheOnSessionEnd(queryClient));
    await unmount();

    await act(async () => useSessionStore.getState().clearSession());

    expect(clearSpy).not.toHaveBeenCalled();
  });
});

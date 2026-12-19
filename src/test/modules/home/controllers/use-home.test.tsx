import { act, renderHook } from '@testing-library/react';

import { meKeys } from '@/data/queries/me-keys';
import { meRepository } from '@/data/repository/me-repository';
import { useHome } from '@/modules/home/controllers/use-home';
import { initialSessionState, useSessionStore } from '@/store/use-session-store';
import { createTestClient, makeWrapper } from '@/test/support/query-client';
import { customerUser } from '@/test/support/session';

function clientWithoutMe() {
  const client = createTestClient();
  client.removeQueries({ queryKey: meKeys.all });
  return client;
}

describe('useHome', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('visitante: nenhum GET /me, "Olá!" sem foto, sem erro, isGuest', () => {
    useSessionStore.setState({ ...initialSessionState, status: 'unauthenticated' });
    const get = vi.spyOn(meRepository, 'get');

    const { result } = renderHook(() => useHome(), { wrapper: makeWrapper(clientWithoutMe()) });

    expect(get).not.toHaveBeenCalled();
    expect(result.current).toMatchObject({
      isGuest: true,
      isError: false,
      greeting: 'Olá!',
      avatar: null,
      isEmailVerified: true,
      sessionEndNotice: null,
    });
  });

  it('com sessao: "Olá!" sem foto enquanto o /me chega (nao bloqueia), depois o primeiro nome e as iniciais', async () => {
    useSessionStore.getState().setSession('access-1');
    const get = vi.spyOn(meRepository, 'get').mockResolvedValue({ ...customerUser, name: 'Ana Souza' });

    const { result } = renderHook(() => useHome(), { wrapper: makeWrapper(clientWithoutMe()) });

    expect(result.current).toMatchObject({ greeting: 'Olá!', avatar: null, isError: false });
    await vi.waitFor(() => expect(result.current.greeting).toBe('Olá, Ana!'));
    expect(result.current.avatar).toEqual({ photoUrl: customerUser.photoUrl, initials: 'AS' });
    expect(result.current.isGuest).toBe(false);
    expect(get).toHaveBeenCalledTimes(1);
  });

  it('falha do /me sem dados: erro; retry refaz so o /me', async () => {
    useSessionStore.getState().setSession('access-1');
    const get = vi
      .spyOn(meRepository, 'get')
      .mockRejectedValueOnce(new Error('falhou'))
      .mockResolvedValueOnce(customerUser);

    const { result } = renderHook(() => useHome(), { wrapper: makeWrapper(clientWithoutMe()) });
    await vi.waitFor(() => expect(result.current.isError).toBe(true));

    act(() => result.current.retry());

    await vi.waitFor(() => expect(result.current.greeting).toBe('Olá, Ana!'));
    expect(result.current.isError).toBe(false);
    expect(get).toHaveBeenCalledTimes(2);
  });

  it('sair com o Inicio montado: o /me nao e pedido de novo', async () => {
    useSessionStore.getState().setSession('access-1');
    const get = vi.spyOn(meRepository, 'get').mockResolvedValue(customerUser);
    const client = clientWithoutMe();
    const { result } = renderHook(() => useHome(), { wrapper: makeWrapper(client) });
    await vi.waitFor(() => expect(result.current.greeting).toBe('Olá, Ana!'));

    act(() => {
      useSessionStore.getState().clearSession();
      client.clear();
    });

    expect(result.current).toMatchObject({ isGuest: true, greeting: 'Olá!', avatar: null });
    expect(get).toHaveBeenCalledTimes(1);
  });
});

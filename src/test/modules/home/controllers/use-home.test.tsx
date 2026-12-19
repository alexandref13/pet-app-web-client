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

  it('visitante: nenhum GET /me, sem carregando nem erro, isGuest', () => {
    useSessionStore.setState({ ...initialSessionState, status: 'unauthenticated' });
    const get = vi.spyOn(meRepository, 'get');

    const { result } = renderHook(() => useHome(), { wrapper: makeWrapper(clientWithoutMe()) });

    expect(get).not.toHaveBeenCalled();
    expect(result.current).toMatchObject({
      isGuest: true,
      isLoading: false,
      isError: false,
      greetingName: '',
      isEmailVerified: true,
      sessionEndNotice: null,
    });
  });

  it('com sessao busca o /me e cumprimenta', async () => {
    useSessionStore.getState().setSession('access-1');
    const get = vi.spyOn(meRepository, 'get').mockResolvedValue(customerUser);

    const { result } = renderHook(() => useHome(), { wrapper: makeWrapper(clientWithoutMe()) });

    expect(result.current.isLoading).toBe(true);
    await vi.waitFor(() => expect(result.current.greetingName).toBe('Ana'));
    expect(result.current.isGuest).toBe(false);
    expect(get).toHaveBeenCalledTimes(1);
  });

  it('sair com o Inicio montado: o /me nao e pedido de novo', async () => {
    useSessionStore.getState().setSession('access-1');
    const get = vi.spyOn(meRepository, 'get').mockResolvedValue(customerUser);
    const client = clientWithoutMe();
    const { result } = renderHook(() => useHome(), { wrapper: makeWrapper(client) });
    await vi.waitFor(() => expect(result.current.greetingName).toBe('Ana'));

    act(() => {
      useSessionStore.getState().clearSession();
      client.clear();
    });

    expect(result.current).toMatchObject({ isGuest: true, isLoading: false, greetingName: '' });
    expect(get).toHaveBeenCalledTimes(1);
  });
});

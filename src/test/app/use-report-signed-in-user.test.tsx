import { QueryClient } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';

import { useClearCacheOnSessionEnd } from '@/app/use-clear-cache-on-session-end';
import { useReportSignedInUser } from '@/app/use-report-signed-in-user';
import { meRepository, toUser } from '@/data/repository/me-repository';
import { initialSessionState, useSessionStore } from '@/store/use-session-store';
import { installFakeReporter, type FakeReporter } from '@/test/support/error-reporter';
import { makeWrapper } from '@/test/support/query-client';
import { customerMeDto } from '@/test/support/session';

const USER_ID = '5b0e2a4c-8d1f-4e3a-9b7c-6f2d1a0e9c84';

function setup() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  return renderHook(
    () => {
      // Como no App: o fim da sessão limpa o cache
      useClearCacheOnSessionEnd(client);
      useReportSignedInUser();
    },
    { wrapper: makeWrapper(client) },
  );
}

describe('useReportSignedInUser', () => {
  let reporter: FakeReporter;

  beforeEach(() => {
    useSessionStore.setState(initialSessionState);
    reporter = installFakeReporter();
  });

  afterEach(() => {
    reporter.restore();
    vi.restoreAllMocks();
  });

  it('com sessao: busca o /me uma vez e informa so o UUID; ao sair, null', async () => {
    const get = vi.spyOn(meRepository, 'get').mockResolvedValue(toUser({ ...customerMeDto, id: USER_ID }));
    useSessionStore.getState().setSession('access-1');
    setup();

    await waitFor(() => expect(reporter.userIds).toEqual([USER_ID]));
    expect(get).toHaveBeenCalledTimes(1);

    await act(async () => useSessionStore.getState().clearSession());

    expect(reporter.userIds).toEqual([USER_ID, null]);
  });

  it('visitante (e o boot ainda desconhecido): nenhuma requisicao e nunca setUser', async () => {
    const get = vi.spyOn(meRepository, 'get');
    setup();
    await act(async () => useSessionStore.getState().clearSession());

    expect(get).not.toHaveBeenCalled();
    expect(reporter.userIds).toEqual([]);
  });

  it('entrar depois de montar (visitante → conta): setUser uma vez', async () => {
    vi.spyOn(meRepository, 'get').mockResolvedValue(toUser({ ...customerMeDto, id: USER_ID }));
    useSessionStore.getState().clearSession();
    setup();

    await act(async () => useSessionStore.getState().setSession('access-1'));

    await waitFor(() => expect(reporter.userIds).toEqual([USER_ID]));
  });
});

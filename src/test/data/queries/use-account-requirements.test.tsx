import { act, renderHook, waitFor } from '@testing-library/react';

import { ApiError } from '@/data/datasource/api-error';
import type { User } from '@/data/models/user';
import { meKeys } from '@/data/queries/me-keys';
import { useAccountRequirements } from '@/data/queries/use-account-requirements';
import { meRepository } from '@/data/repository/me-repository';
import { PET_ID } from '@/test/support/pets';
import { createTestClient, makeWrapper } from '@/test/support/query-client';
import { customerUser, unverifiedUser } from '@/test/support/session';

const NOW = 1_766_000_000_000;
const readyUser: User = { ...customerUser, petIds: [PET_ID] };

function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function renderRequirements({ user = unverifiedUser as User | null, updatedAt = NOW } = {}) {
  const client = createTestClient();
  client.removeQueries({ queryKey: meKeys.detail() });
  if (user) client.setQueryData(meKeys.detail(), user, { updatedAt });
  const view = renderHook(() => useAccountRequirements('booking'), { wrapper: makeWrapper(client) });
  return { client, ...view };
}

describe('useAccountRequirements', () => {
  it('pendencias vem do /me em cache, sem buscar ao montar', async () => {
    const getMe = vi.spyOn(meRepository, 'get');
    const { result } = renderRequirements();

    expect(result.current.missing).toEqual(['email', 'pet']);
    expect(result.current.hasData).toBe(true);
    expect(result.current.dataUpdatedAt).toBe(NOW);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(getMe).not.toHaveBeenCalled();
  });

  it('revalidate com unlessUpdatedAfter pula quando o /me e mais novo e nao esta invalidado', async () => {
    const getMe = vi.spyOn(meRepository, 'get').mockResolvedValue(readyUser);
    const { result } = renderRequirements({ updatedAt: NOW });

    await act(() => result.current.revalidate({ unlessUpdatedAfter: NOW - 1 }));

    expect(getMe).not.toHaveBeenCalled();
  });

  it.each([
    ['o /me e do mesmo instante da saida', NOW, false],
    ['o /me e mais velho que a saida', NOW + 1, false],
    ['o /me e mais novo, mas invalidado', NOW - 1, true],
  ])('revalidate busca quando %s', async (_label, leftAt, invalidate) => {
    const getMe = vi.spyOn(meRepository, 'get').mockResolvedValue(readyUser);
    const { result, client } = renderRequirements({ updatedAt: NOW });
    if (invalidate) await act(() => client.invalidateQueries({ queryKey: meKeys.all, refetchType: 'none' }));

    await act(() => result.current.revalidate({ unlessUpdatedAfter: leftAt }));

    expect(getMe).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(result.current.missing).toEqual([]));
  });

  it('revalidate junta-se ao GET em voo (um so GET)', async () => {
    const pending = deferred<User>();
    const getMe = vi.spyOn(meRepository, 'get').mockReturnValue(pending.promise);
    const { result, client } = renderRequirements();

    void client.refetchQueries({ queryKey: meKeys.detail() });
    const revalidated = result.current.revalidate();
    pending.resolve(readyUser);
    await act(() => revalidated);

    expect(getMe).toHaveBeenCalledTimes(1);
    expect(result.current.readMissingNow()).toEqual([]);
  });

  it('refresh forca um GET novo mesmo com um em voo', async () => {
    const pending = deferred<User>();
    const getMe = vi.spyOn(meRepository, 'get').mockReturnValueOnce(pending.promise).mockResolvedValue(readyUser);
    const { result, client } = renderRequirements();

    void client.refetchQueries({ queryKey: meKeys.detail() });
    act(() => result.current.refresh());

    await waitFor(() => expect(result.current.missing).toEqual([]));
    expect(getMe).toHaveBeenCalledTimes(2);
    pending.resolve(unverifiedUser);
  });

  it('falha sem dado: indisponivel, sem pendencias e readMissingNow null', async () => {
    vi.spyOn(meRepository, 'get').mockRejectedValue(new ApiError({ status: 500, code: 'INTERNAL_ERROR', message: 'Erro.' }));
    const { result } = renderRequirements({ user: null });

    await act(() => result.current.revalidate());

    await waitFor(() => expect(result.current.isUnavailable).toBe(true));
    expect(result.current.hasData).toBe(false);
    expect(result.current.missing).toEqual([]);
    expect(result.current.dataUpdatedAt).toBe(0);
    expect(result.current.readMissingNow()).toBeNull();
  });

  it('falha com dado em cache continua disponivel', async () => {
    vi.spyOn(meRepository, 'get').mockRejectedValue(new ApiError({ status: 500, code: 'INTERNAL_ERROR', message: 'Erro.' }));
    const { result } = renderRequirements();

    await act(() => result.current.revalidate());

    expect(result.current.isUnavailable).toBe(false);
    expect(result.current.missing).toEqual(['email', 'pet']);
  });
});

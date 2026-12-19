import type { QueryClient } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';

import { ApiError } from '@/data/datasource/api-error';
import type { User } from '@/data/models/user';
import { meKeys } from '@/data/queries/me-keys';
import { useMeQuery } from '@/data/queries/use-me-query';
import { meRepository, toUser } from '@/data/repository/me-repository';
import { addressesDatasource } from '@/modules/account/data/datasource/addresses-datasource';
import { profileDatasource } from '@/modules/account/data/datasource/profile-datasource';
import type { AddressInput } from '@/modules/account/data/models/address';
import { toUserAddressList } from '@/modules/account/data/repository/addresses-repository';
import { addressesKeys } from '@/modules/account/data/queries/addresses-keys';
import {
  useCreateAddressMutation,
  useDeleteAddressMutation,
  useSetDefaultAddressMutation,
  useUpdateAddressMutation,
} from '@/modules/account/data/queries/use-address-mutations';
import { useUpdateProfileMutation } from '@/modules/account/data/queries/use-update-profile-mutation';
import {
  ADDRESS_ID,
  OTHER_ADDRESS_ID,
  addressNotFoundError,
  defaultAddressDto,
  otherAddressDto,
} from '@/test/support/account';
import { createTestClient, makeWrapper } from '@/test/support/query-client';
import { customerMeDto } from '@/test/support/session';

vi.mock('@/modules/account/data/datasource/addresses-datasource');
vi.mock('@/modules/account/data/datasource/profile-datasource');

const input: AddressInput = {
  label: null,
  zipCode: '01310100',
  street: 'Avenida Paulista',
  number: '1000',
  complement: null,
  neighborhood: 'Bela Vista',
  city: 'São Paulo',
  state: 'SP',
};

function setup() {
  const client = createTestClient();
  client.setQueryData(addressesKeys.list(), toUserAddressList([defaultAddressDto, otherAddressDto]));
  return client;
}

function isInvalidated(client: QueryClient, key: readonly unknown[]): boolean {
  return client.getQueryState(key)?.isInvalidated ?? false;
}

describe('mutations de endereco: lista sempre, /me so quando o padrao pode ter mudado (MOB-025)', () => {
  it.each([
    ['cadastro de nao padrao', { ...otherAddressDto, is_default: false }, false],
    ['cadastro que vira padrao', { ...otherAddressDto, is_default: true }, true],
  ])('%s', async (_label, response, expectMe) => {
    vi.mocked(addressesDatasource.create).mockResolvedValue(response);
    const client = setup();
    const { result } = renderHook(() => useCreateAddressMutation(), { wrapper: makeWrapper(client) });

    await act(() => result.current.mutateAsync(input));

    expect(isInvalidated(client, addressesKeys.list())).toBe(true);
    expect(isInvalidated(client, meKeys.detail())).toBe(expectMe);
  });

  it.each([
    ['edicao do nao padrao', otherAddressDto, false],
    ['edicao do padrao', defaultAddressDto, true],
  ])('%s', async (_label, response, expectMe) => {
    vi.mocked(addressesDatasource.update).mockResolvedValue(response);
    const client = setup();
    const { result } = renderHook(() => useUpdateAddressMutation(), { wrapper: makeWrapper(client) });

    await act(() => result.current.mutateAsync({ id: response.id, input }));

    expect(isInvalidated(client, addressesKeys.list())).toBe(true);
    expect(isInvalidated(client, meKeys.detail())).toBe(expectMe);
  });

  it('tornar padrao: lista e /me', async () => {
    vi.mocked(addressesDatasource.setDefault).mockResolvedValue(undefined);
    const client = setup();
    const { result } = renderHook(() => useSetDefaultAddressMutation(), { wrapper: makeWrapper(client) });

    await act(() => result.current.mutateAsync(OTHER_ADDRESS_ID));

    expect(isInvalidated(client, addressesKeys.list())).toBe(true);
    expect(isInvalidated(client, meKeys.detail())).toBe(true);
  });

  it.each([
    ['nao padrao (lido do cache)', OTHER_ADDRESS_ID, false],
    ['padrao', ADDRESS_ID, true],
    ['fora do cache (conta como padrao)', '11111111-2222-4333-8444-555555555555', true],
  ])('exclusao do %s', async (_label, id, expectMe) => {
    vi.mocked(addressesDatasource.remove).mockResolvedValue(undefined);
    const client = setup();
    const { result } = renderHook(() => useDeleteAddressMutation(), { wrapper: makeWrapper(client) });

    await act(() => result.current.mutateAsync(id));

    expect(isInvalidated(client, addressesKeys.list())).toBe(true);
    expect(isInvalidated(client, meKeys.detail())).toBe(expectMe);
  });

  it.each([
    ['cadastro', () => vi.mocked(addressesDatasource.create).mockRejectedValue(addressNotFoundError())],
    ['exclusao do nao padrao', () => vi.mocked(addressesDatasource.remove).mockRejectedValue(addressNotFoundError())],
  ])('erro no %s: lista e /me', async (label, arrange) => {
    arrange();
    const client = setup();
    const { result } = renderHook(
      () => ({ create: useCreateAddressMutation(), remove: useDeleteAddressMutation() }),
      { wrapper: makeWrapper(client) },
    );

    await act(async () => {
      const run = label === 'cadastro' ? result.current.create.mutateAsync(input) : result.current.remove.mutateAsync(OTHER_ADDRESS_ID);
      await run.catch(() => undefined);
    });

    expect(isInvalidated(client, addressesKeys.list())).toBe(true);
    expect(isInvalidated(client, meKeys.detail())).toBe(true);
  });
});

describe('useUpdateProfileMutation', () => {
  it('sucesso: grava a resposta no /me sem marcar para nova busca', async () => {
    const saved = { ...customerMeDto, name: 'Ana Maria' };
    vi.mocked(profileDatasource.update).mockResolvedValue(saved);
    const client = createTestClient();
    const { result } = renderHook(() => useUpdateProfileMutation(), { wrapper: makeWrapper(client) });

    await act(() =>
      result.current.mutateAsync({
        input: { name: 'Ana Maria', phone: '11987654321', birthDate: null },
        photo: { type: 'keep' },
      }),
    );

    expect(client.getQueryData(meKeys.detail())).toEqual(toUser(saved));
    expect(isInvalidated(client, meKeys.detail())).toBe(false);
  });

  it('GET /me em andamento antes do PUT e refeito (nao desfaz o que foi salvo)', async () => {
    const saved = { ...customerMeDto, name: 'Ana Maria' };
    vi.mocked(profileDatasource.update).mockResolvedValue(saved);
    const client = createTestClient();
    client.removeQueries({ queryKey: meKeys.all });
    let resolveFirst!: (user: User) => void;
    const getSpy = vi
      .spyOn(meRepository, 'get')
      .mockImplementationOnce(() => new Promise<User>((resolve) => (resolveFirst = resolve)))
      .mockResolvedValue(toUser(saved));
    const { result } = renderHook(() => ({ me: useMeQuery(), update: useUpdateProfileMutation() }), {
      wrapper: makeWrapper(client),
    });
    await waitFor(() => expect(getSpy).toHaveBeenCalledTimes(1));

    await act(() =>
      result.current.update.mutateAsync({
        input: { name: 'Ana Maria', phone: '11987654321', birthDate: null },
        photo: { type: 'keep' },
      }),
    );
    await act(async () => resolveFirst(toUser(customerMeDto)));

    await waitFor(() => expect(getSpy).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(result.current.me.data?.name).toBe('Ana Maria'));
    getSpy.mockRestore();
  });

  it('erro: o /me e buscado de novo', async () => {
    vi.mocked(profileDatasource.update).mockRejectedValue(
      new ApiError({ status: 500, code: 'INTERNAL_ERROR', message: 'Erro.' }),
    );
    const client = createTestClient();
    const { result } = renderHook(() => useUpdateProfileMutation(), { wrapper: makeWrapper(client) });

    await act(async () => {
      await result.current
        .mutateAsync({ input: { name: 'Ana', phone: '11987654321', birthDate: null }, photo: { type: 'keep' } })
        .catch(() => undefined);
    });

    expect(isInvalidated(client, meKeys.detail())).toBe(true);
  });
});

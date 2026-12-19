import { renderHook, waitFor } from '@testing-library/react';

import { ApiError } from '@/data/datasource/api-error';
import { useStoreProfile } from '@/modules/stores/controllers/use-store-profile';
import { storesDatasource } from '@/modules/stores/data/datasource/stores-datasource';
import { storesKeys } from '@/modules/stores/data/queries/stores-keys';
import { toStoreProfile } from '@/modules/stores/data/repository/stores-repository';
import { createTestClient, makeWrapper } from '@/test/support/query-client';
import { STORE_ID, storeProfileDto } from '@/test/support/stores';

vi.mock('@/modules/stores/data/datasource/stores-datasource');

const get = vi.mocked(storesDatasource.get);
const STALE_MS = 6 * 60_000;
const storeNotFound = () => new ApiError({ status: 404, code: 'STORE_NOT_FOUND', message: 'Loja não encontrada.' });
const malformed = () => new ApiError({ status: 400, code: 'MALFORMED_REQUEST', message: 'Requisição inválida.' });
const serverError = () => new ApiError({ status: 500, code: 'INTERNAL_ERROR', message: 'Erro do servidor.' });

function setup(storeId = STORE_ID, client = createTestClient()) {
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  const hook = renderHook(({ id }: { id: string }) => useStoreProfile(id), {
    wrapper: makeWrapper(client),
    initialProps: { id: storeId },
  });
  return { ...hook, client, invalidate };
}

const listInvalidations = (invalidate: ReturnType<typeof setup>['invalidate']) =>
  invalidate.mock.calls.filter(([filters]) => JSON.stringify(filters?.queryKey) === JSON.stringify(storesKeys.lists()));

describe('useStoreProfile', () => {
  beforeEach(() => {
    get.mockResolvedValue(storeProfileDto);
  });

  it('carregando com o título "Loja"; depois o nome da loja e offersServices', async () => {
    const { result } = setup();

    expect(result.current.isLoading).toBe(true);
    expect(result.current.pageTitle).toBe('Loja');
    expect(result.current.offersServices).toBe(false);

    await waitFor(() => expect(result.current.view).not.toBeNull());
    expect(result.current.pageTitle).toBe('Loja Demo Pet App');
    expect(result.current.offersServices).toBe(true);
    expect(result.current.isLoading).toBe(false);
    expect(get).toHaveBeenCalledWith(STORE_ID);
  });

  it('404 STORE_NOT_FOUND: indisponível e invalida as listas de lojas uma vez', async () => {
    get.mockRejectedValue(storeNotFound());
    const { result, rerender, invalidate } = setup();

    await waitFor(() => expect(result.current.isNotFound).toBe(true));
    expect(result.current.pageTitle).toBe('Loja indisponível');
    expect(result.current.isError).toBe(false);
    expect(result.current.isLoading).toBe(false);
    rerender({ id: STORE_ID });
    rerender({ id: STORE_ID });

    expect(listInvalidations(invalidate)).toHaveLength(1);
  });

  it('400 MALFORMED_REQUEST (id que não é UUID): indisponível, sem invalidar as listas', async () => {
    get.mockRejectedValue(malformed());
    const { result, invalidate } = setup('abc');

    await waitFor(() => expect(result.current.isNotFound).toBe(true));
    expect(result.current.pageTitle).toBe('Loja indisponível');
    expect(listInvalidations(invalidate)).toHaveLength(0);
  });

  it('erro no primeiro carregamento: isError com a mensagem e retry refaz', async () => {
    get.mockRejectedValueOnce(serverError());
    const { result } = setup();

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.errorMessage).toBe('Erro do servidor.');
    expect(result.current.isNotFound).toBe(false);
    expect(result.current.pageTitle).toBe('Loja');

    result.current.retry();

    await waitFor(() => expect(result.current.view?.name).toBe('Loja Demo Pet App'));
    expect(result.current.isError).toBe(false);
    expect(get).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['5xx', serverError],
    ['404', storeNotFound],
  ])('perfil em cache + recarga que falha (%s): o perfil fica, sem erro nem indisponível', async (_label, makeError) => {
    const client = createTestClient();
    // Perfil velho (mais de 5 min): a montagem recarrega
    client.setQueryData(storesKeys.detail(STORE_ID), toStoreProfile(storeProfileDto), { updatedAt: Date.now() - STALE_MS });
    get.mockRejectedValue(makeError());
    const { result, invalidate } = setup(STORE_ID, client);

    await waitFor(() => expect(get).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(client.getQueryState(storesKeys.detail(STORE_ID))?.status).toBe('error'));

    expect(result.current.view?.name).toBe('Loja Demo Pet App');
    expect(result.current.isError).toBe(false);
    expect(result.current.isNotFound).toBe(false);
    expect(listInvalidations(invalidate)).toHaveLength(0);
  });
});

import { act, renderHook, waitFor } from '@testing-library/react';

import { ApiError } from '@/data/datasource/api-error';
import { useStoreServices } from '@/modules/stores/controllers/use-store-services';
import { storesDatasource } from '@/modules/stores/data/datasource/stores-datasource';
import type { StoreServicePageDto } from '@/modules/stores/data/dtos/store-dto';
import { createTestClient, makeWrapper } from '@/test/support/query-client';
import { makeServiceDto, SERVICE_ID, serviceDto, servicePageDto, STORE_ID } from '@/test/support/stores';

vi.mock('@/modules/stores/data/datasource/stores-datasource');

const listServices = vi.mocked(storesDatasource.listServices);
const serverError = () => new ApiError({ status: 500, code: 'INTERNAL_ERROR', message: 'Erro do servidor.' });
const storeNotFound = () => new ApiError({ status: 404, code: 'STORE_NOT_FOUND', message: 'Loja não encontrada.' });

const TOTAL = 25; // 2 páginas
const firstPage = () =>
  servicePageDto({ items: Array.from({ length: 20 }, (_, index) => makeServiceDto(index + 1)), totalItems: TOTAL });
// A 2ª página repete o último da 1ª (o catálogo mudou entre as páginas)
const secondPage = () =>
  servicePageDto({
    items: [makeServiceDto(20), ...Array.from({ length: 5 }, (_, index) => makeServiceDto(index + 21))],
    page: 1,
    totalItems: TOTAL,
  });

function setup(enabled = true) {
  const client = createTestClient();
  return renderHook(({ on }: { on: boolean }) => useStoreServices(STORE_ID, on), {
    wrapper: makeWrapper(client),
    initialProps: { on: enabled },
  });
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('useStoreServices', () => {
  beforeEach(() => {
    listServices.mockImplementation(async (_storeId, page) => (page === 0 ? firstPage() : secondPage()));
  });

  it('desabilitado (loja sem serviços): nenhuma requisição e nada carregando', async () => {
    const { result } = setup(false);
    await act(async () => new Promise((resolve) => setTimeout(resolve, 20)));

    expect(listServices).not.toHaveBeenCalled();
    expect(result.current.isLoading).toBe(false);
    expect(result.current.items).toEqual([]);
  });

  it('primeira página: linhas com o caminho do agendamento, resumo e "mostrar mais"', async () => {
    const { result } = setup();

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.items).toHaveLength(20));

    expect(listServices).toHaveBeenCalledWith(STORE_ID, 0);
    expect(result.current.items[0]).toEqual(
      expect.objectContaining({
        name: 'Serviço 1',
        metaLabel: 'Banho · 45 min',
        bookingTo: `/lojas/${STORE_ID}/agendar?servico=c4a20000-0000-4000-8000-000000000001`,
      }),
    );
    expect(result.current.summary).toBe('20 serviços');
    expect(result.current.hasMore).toBe(true);
  });

  it('mostrar mais: acrescenta a página sem repetir id e some na última', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.items).toHaveLength(20));

    act(() => result.current.loadMore());

    await waitFor(() => expect(result.current.items).toHaveLength(25));
    expect(new Set(result.current.items.map((item) => item.id)).size).toBe(25);
    expect(result.current.items.map((item) => item.name).slice(-2)).toEqual(['Serviço 24', 'Serviço 25']);
    expect(result.current.summary).toBe('25 serviços');
    expect(result.current.hasMore).toBe(false);
    expect(listServices.mock.calls).toEqual([
      [STORE_ID, 0],
      [STORE_ID, 1],
    ]);
  });

  it('clique duplo no mostrar mais pede a página uma vez; o resumo só muda quando a página chega', async () => {
    const next = deferred<StoreServicePageDto>();
    const { result } = setup();
    await waitFor(() => expect(result.current.items).toHaveLength(20));
    listServices.mockImplementation(() => next.promise);

    act(() => result.current.loadMore());
    await waitFor(() => expect(result.current.isLoadingMore).toBe(true));
    act(() => result.current.loadMore());

    expect(listServices).toHaveBeenCalledTimes(2);
    expect(result.current.summary).toBe('20 serviços');

    await act(async () => next.resolve(secondPage()));
    await waitFor(() => expect(result.current.summary).toBe('25 serviços'));
    expect(result.current.isLoadingMore).toBe(false);
  });

  it('próxima página falha: as linhas ficam, erro inline e "tentar novamente" pede de novo', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.items).toHaveLength(20));
    listServices.mockRejectedValueOnce(serverError());

    act(() => result.current.loadMore());

    await waitFor(() => expect(result.current.isLoadMoreError).toBe(true));
    expect(result.current.items).toHaveLength(20);
    expect(result.current.isError).toBe(false);
    expect(result.current.errorMessage).toBe('Erro do servidor.');
    expect(result.current.hasMore).toBe(true);

    act(() => result.current.retryLoadMore());

    await waitFor(() => expect(result.current.items).toHaveLength(25));
    expect(result.current.isLoadMoreError).toBe(false);
  });

  it('lista vazia: isEmpty, sem resumo nem "mostrar mais"', async () => {
    listServices.mockResolvedValue(servicePageDto({ items: [] }));
    const { result } = setup();

    await waitFor(() => expect(result.current.isEmpty).toBe(true));
    expect(result.current.summary).toBeNull();
    expect(result.current.hasMore).toBe(false);
  });

  it('1 serviço: resumo no singular', async () => {
    listServices.mockResolvedValue(servicePageDto({ items: [serviceDto] }));
    const { result } = setup();

    await waitFor(() => expect(result.current.summary).toBe('1 serviço'));
    expect(result.current.items[0].id).toBe(SERVICE_ID);
  });

  it('primeiro carregamento com erro: isError e retry refaz', async () => {
    listServices.mockRejectedValueOnce(serverError());
    const { result } = setup();

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.errorMessage).toBe('Erro do servidor.');

    act(() => result.current.retry());

    await waitFor(() => expect(result.current.items).toHaveLength(20));
    expect(result.current.isError).toBe(false);
  });

  it('404 da lista: loja indisponível na seção, não erro genérico', async () => {
    listServices.mockRejectedValue(storeNotFound());
    const { result } = setup();

    await waitFor(() => expect(result.current.isStoreNotFound).toBe(true));
    expect(result.current.isError).toBe(false);
  });
});

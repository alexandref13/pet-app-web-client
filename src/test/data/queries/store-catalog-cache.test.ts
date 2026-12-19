import { QueryClient, type InfiniteData } from '@tanstack/react-query';

import type { StoreService, StoreServicePage } from '@/data/models/store';
import { FRESHNESS } from '@/data/queries/query-freshness';
import { findInFreshStoreServices } from '@/data/queries/store-catalog-cache';
import { storesKeys } from '@/data/queries/stores-keys';
import { toStoreProfile, toStoreService } from '@/data/repository/stores-repository';
import { makeServiceDto, SERVICE_ID, serviceDto, STORE_ID, storeProfileDto } from '@/test/support/stores';

const NOW = Date.parse('2026-12-01T12:00:00Z');
const service = toStoreService(serviceDto);
const other = (index: number) => toStoreService(makeServiceDto(index));

function pages(items: StoreService[][]): InfiniteData<StoreServicePage> {
  return {
    pages: items.map((pageItems, page) => ({
      items: pageItems,
      page,
      size: 20,
      totalItems: 40,
      totalPages: items.length,
    })),
    pageParams: items.map((_, page) => page),
  };
}

describe('findInFreshStoreServices', () => {
  let client: QueryClient;

  function seedProfile(updatedAt = NOW) {
    client.setQueryData(storesKeys.detail(STORE_ID), toStoreProfile(storeProfileDto), { updatedAt });
  }

  function seedServices(data: InfiniteData<StoreServicePage>, updatedAt = NOW) {
    client.setQueryData(storesKeys.services(STORE_ID), data, { updatedAt });
  }

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  });

  afterEach(() => {
    client.clear();
    vi.useRealTimers();
  });

  it('acha o serviço em qualquer página, com o nome da loja e a idade da entrada mais velha', () => {
    seedProfile(NOW - 60_000);
    seedServices(pages([[other(1), other(2)], [other(3), service]]), NOW - 10_000);

    expect(findInFreshStoreServices(client, STORE_ID, SERVICE_ID)).toEqual({
      service,
      storeName: storeProfileDto.name,
      dataUpdatedAt: NOW - 60_000,
    });
  });

  it('serviço fora das páginas carregadas: nada', () => {
    seedProfile();
    seedServices(pages([[other(1)]]));

    expect(findInFreshStoreServices(client, STORE_ID, SERVICE_ID)).toBeUndefined();
  });

  it('sem o detalhe da loja (sem o nome): nada', () => {
    seedServices(pages([[service]]));

    expect(findInFreshStoreServices(client, STORE_ID, SERVICE_ID)).toBeUndefined();
  });

  it('sem a lista de serviços: nada', () => {
    seedProfile();

    expect(findInFreshStoreServices(client, STORE_ID, SERVICE_ID)).toBeUndefined();
  });

  it('outra loja: nada', () => {
    seedProfile();
    seedServices(pages([[service]]));

    expect(findInFreshStoreServices(client, '5e110000-0000-4000-8000-000000000003', SERVICE_ID)).toBeUndefined();
  });

  it('fora da janela do catálogo (qualquer uma das duas entradas): nada', () => {
    seedProfile(NOW - FRESHNESS.catalog);
    seedServices(pages([[service]]));
    expect(findInFreshStoreServices(client, STORE_ID, SERVICE_ID)).toBeUndefined();

    seedProfile();
    seedServices(pages([[service]]), NOW - FRESHNESS.catalog);
    expect(findInFreshStoreServices(client, STORE_ID, SERVICE_ID)).toBeUndefined();

    seedServices(pages([[service]]), NOW - FRESHNESS.catalog + 1);
    expect(findInFreshStoreServices(client, STORE_ID, SERVICE_ID)).toBeDefined();
  });

  it('lista invalidada: nada', async () => {
    seedProfile();
    seedServices(pages([[service]]));
    await client.invalidateQueries({ queryKey: storesKeys.services(STORE_ID), refetchType: 'none' });

    expect(findInFreshStoreServices(client, STORE_ID, SERVICE_ID)).toBeUndefined();
  });

  it('detalhe invalidado: nada', async () => {
    seedProfile();
    seedServices(pages([[service]]));
    await client.invalidateQueries({ queryKey: storesKeys.detail(STORE_ID), exact: true, refetchType: 'none' });

    expect(findInFreshStoreServices(client, STORE_ID, SERVICE_ID)).toBeUndefined();
  });
});

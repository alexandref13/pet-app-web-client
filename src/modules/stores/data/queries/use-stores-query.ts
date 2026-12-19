import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { FRESHNESS } from '@/data/queries/query-freshness';

import type { StoreListParams } from '../models/store';
import { storesRepository } from '../repository/stores-repository';

import { storesKeys } from './stores-keys';

// Catálogo das lojas (5 min); a página anterior continua na tela enquanto a nova chega (placeholderData)
export function useStoresQuery(params: StoreListParams) {
  return useQuery({
    queryKey: storesKeys.list(params),
    queryFn: () => storesRepository.list(params),
    staleTime: FRESHNESS.catalog,
    placeholderData: keepPreviousData,
  });
}

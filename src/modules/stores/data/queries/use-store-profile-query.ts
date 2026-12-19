import { useQuery } from '@tanstack/react-query';

import { FRESHNESS } from '@/data/queries/query-freshness';

import { storesRepository } from '@/data/repository/stores-repository';

import { storesKeys } from '@/data/queries/stores-keys';

// Perfil público da loja (catálogo, 5 min): voltar à mesma loja dentro do prazo não pede de novo
export function useStoreProfileQuery(storeId: string) {
  return useQuery({
    queryKey: storesKeys.detail(storeId),
    queryFn: () => storesRepository.get(storeId),
    staleTime: FRESHNESS.catalog,
  });
}

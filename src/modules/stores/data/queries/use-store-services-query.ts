import { useInfiniteQuery } from '@tanstack/react-query';

import { FRESHNESS } from '@/data/queries/query-freshness';

import { storesRepository } from '@/data/repository/stores-repository';

import { storesKeys } from '@/data/queries/stores-keys';

// Serviços da loja em páginas de 20, uma lista em cache por loja (catálogo, 5 min). enabled: só depois do perfil
// confirmar offers.services (MOB-017 D6), então loja sem serviços não faz a requisição
export function useStoreServicesQuery(storeId: string, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: storesKeys.services(storeId),
    queryFn: ({ pageParam }) => storesRepository.listServices(storeId, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.page + 1 < last.totalPages ? last.page + 1 : undefined),
    staleTime: FRESHNESS.catalog,
    enabled,
  });
}

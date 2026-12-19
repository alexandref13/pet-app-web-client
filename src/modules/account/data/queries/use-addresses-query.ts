import { useQuery } from '@tanstack/react-query';

import { FRESHNESS } from '@/data/queries/query-freshness';

import { addressesRepository } from '../repository/addresses-repository';

import { addressesKeys } from './addresses-keys';

// Lista de endereços (padrão primeiro). Dono: a página de endereços e o formulário (pré-preenchimento da edição)
export function useAddressesQuery() {
  return useQuery({
    queryKey: addressesKeys.list(),
    queryFn: () => addressesRepository.list(),
    staleTime: FRESHNESS.identity,
  });
}

import { useQuery } from '@tanstack/react-query';

import { FRESHNESS } from '@/data/queries/query-freshness';

import { petsRepository } from '@/data/repository/pets-repository';

import { petsKeys } from '@/data/queries/pets-keys';

export function usePetsQuery() {
  return useQuery({ queryKey: petsKeys.list(), queryFn: () => petsRepository.list(), staleTime: FRESHNESS.profile });
}

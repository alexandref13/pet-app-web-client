import { useQuery, useQueryClient } from '@tanstack/react-query';

import { listSeed } from '@/data/queries/list-seed';
import { FRESHNESS } from '@/data/queries/query-freshness';

import type { Pet } from '@/data/models/pet';
import { petsRepository } from '@/data/repository/pets-repository';

import { petsKeys } from '@/data/queries/pets-keys';

export function usePetQuery(petId: string) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: petsKeys.detail(petId),
    queryFn: () => petsRepository.get(petId),
    staleTime: FRESHNESS.profile,
    // A linha da lista é o mesmo PetResponse do detalhe: vindo de uma lista fresca, o detalhe abre sem GET nem
    // carregando; de uma lista velha/invalidada, abre com a linha e busca em segundo plano
    ...listSeed<Pet>(queryClient, petsKeys.list(), petId),
  });
}

import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { isSeedOnly } from '@/data/queries/list-seed';
import { getErrorMessage } from '@/shared/helpers/get-error-message';
import { hasApiErrorCode, MALFORMED_REQUEST, PET_NOT_FOUND } from '@/shared/helpers/has-api-error-code';

import { invalidatePetsAndMe } from '../data/queries/pet-not-found-cache';
import { petsKeys } from '../data/queries/pets-keys';
import { usePetQuery } from '../data/queries/use-pet-query';
import { toPetDetailView } from '../service/pet-labels';

export const LOADING_PET_LABEL = 'Carregando pet';

// Carrega um pet (detalhe e edição). Id excluído, de outra conta ou mal formado = "não encontrado".
export function usePetDetail(petId: string) {
  const queryClient = useQueryClient();
  const query = usePetQuery(petId);
  const notifiedIdRef = useRef<string | null>(null);

  const pet = query.data;
  const hasNoData = pet === undefined;
  // Vale também quando o dado é só o seed da lista (nenhuma resposta do detalhe nem escrita o confirmou): o pet pode
  // ter sido excluído em outra aba. Um detalhe confirmado continua na tela se um refetch falhar.
  const isNotFound =
    (hasNoData || isSeedOnly(queryClient, petsKeys.detail(petId))) &&
    query.isError &&
    (hasApiErrorCode(query.error, PET_NOT_FOUND) || hasApiErrorCode(query.error, MALFORMED_REQUEST));

  // A lista e o pet_ids do /me em cache podem ainda ter esse pet: atualiza uma vez por id
  useEffect(() => {
    if (!isNotFound || notifiedIdRef.current === petId) return;
    notifiedIdRef.current = petId;
    invalidatePetsAndMe(queryClient);
  }, [isNotFound, petId, queryClient]);

  const isError = hasNoData && query.isError && !isNotFound;

  return {
    pet: isNotFound ? null : (pet ?? null),
    view: !isNotFound && pet ? toPetDetailView(pet) : null,
    isLoading: hasNoData && query.isPending,
    isNotFound,
    isError,
    errorMessage: isError ? getErrorMessage(query.error) : null,
    retry: () => void query.refetch(),
  };
}

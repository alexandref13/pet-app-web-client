import { useMutation, useQueryClient } from '@tanstack/react-query';

import { meKeys } from '@/data/queries/me-keys';
import { hasApiErrorCode, PET_NOT_FOUND } from '@/shared/helpers/has-api-error-code';

import { petsRepository } from '@/data/repository/pets-repository';

import { handlePetNotFound } from './pet-not-found-cache';
import { petsKeys } from '@/data/queries/pets-keys';
import { writeFreshPetsList } from './pets-list-cache';
import { removeDetailWhenUnobserved } from './remove-detail-when-unobserved';

export function useDeletePetMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => petsRepository.remove(id),
    onSuccess: (_data, id) => {
      removeDetailWhenUnobserved(queryClient, id);
    },
    onSettled: (_data, error, id) => {
      if (error) {
        // 409 PET_HAS_APPOINTMENTS e outros erros não apagaram nada: nada a recarregar
        if (hasApiErrorCode(error, PET_NOT_FOUND)) handlePetNotFound(queryClient, id);
        return;
      }
      // Tirar uma linha mantém a ordem: lista fresca e ociosa é escrita, senão é buscada de novo
      const written = writeFreshPetsList(queryClient, (items) =>
        items.some((item) => item.id === id) ? items.filter((item) => item.id !== id) : null,
      );
      if (!written) void queryClient.invalidateQueries({ queryKey: petsKeys.list() });
      // pet_ids mudou
      void queryClient.invalidateQueries({ queryKey: meKeys.all });
    },
  });
}

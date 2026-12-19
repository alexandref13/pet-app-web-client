import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { PhotoChange } from '@/data/models/image';
import { restartInFlight } from '@/data/queries/restart-in-flight';
import { hasApiErrorCode, PET_NOT_FOUND } from '@/shared/helpers/has-api-error-code';

import type { PetInput } from '@/data/models/pet';
import { petsRepository } from '@/data/repository/pets-repository';

import { handlePetNotFound } from './pet-not-found-cache';
import { petsKeys } from '@/data/queries/pets-keys';
import { writeFreshPetsList } from './pets-list-cache';

export type UpdatePetVariables = { id: string; input: PetInput; photo: PhotoChange };

// Editar não muda pet_ids: o /me nunca é invalidado no sucesso. A linha da lista fresca é trocada pela resposta
// quando o nome (que decide a ordem) não mudou; senão a lista é buscada de novo
export function useUpdatePetMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input, photo }: UpdatePetVariables) => petsRepository.update(id, input, photo),
    onSuccess: (pet, { id }) => {
      queryClient.setQueryData(petsKeys.detail(id), pet);
      // Um GET do detalhe que saiu antes do PUT traria o estado antigo e desfaria o que acabou de ser salvo
      restartInFlight(queryClient, petsKeys.detail(id));
    },
    onSettled: (pet, error, { id }) => {
      if (error) {
        if (hasApiErrorCode(error, PET_NOT_FOUND)) handlePetNotFound(queryClient, id);
        return;
      }
      const written =
        pet !== undefined &&
        writeFreshPetsList(queryClient, (items) => {
          const current = items.find((item) => item.id === id);
          if (!current || current.name !== pet.name) return null;
          return items.map((item) => (item.id === id ? pet : item));
        });
      if (!written) void queryClient.invalidateQueries({ queryKey: petsKeys.list() });
    },
  });
}

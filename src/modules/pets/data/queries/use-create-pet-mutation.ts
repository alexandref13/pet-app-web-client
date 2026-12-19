import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { PhotoChange } from '@/data/models/image';

import type { PetInput } from '@/data/models/pet';
import { petsRepository } from '@/data/repository/pets-repository';

import { invalidatePetsAndMe } from './pet-not-found-cache';
import { petsKeys } from '@/data/queries/pets-keys';

export type CreatePetVariables = { input: PetInput; photo: PhotoChange };

export function useCreatePetMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ input, photo }: CreatePetVariables) => petsRepository.create(input, photo),
    onSuccess: (pet) => {
      queryClient.setQueryData(petsKeys.detail(pet.id), pet);
    },
    onSettled: (_pet, error) => {
      // Pet novo: a ordem da lista e o pet_ids do /me mudaram. Erro não gravou nada
      if (!error) invalidatePetsAndMe(queryClient);
    },
  });
}

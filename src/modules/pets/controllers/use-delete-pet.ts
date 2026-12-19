import { useRef, useState } from 'react';

import { getErrorMessageWithRetry } from '@/shared/helpers/get-error-message';
import { hasApiErrorCode, PET_NOT_FOUND } from '@/shared/helpers/has-api-error-code';

import { useDeletePetMutation } from '../data/queries/use-delete-pet-mutation';
import { PET_DELETED_NOTICE, PET_NOT_FOUND_NOTICE } from '../service/pet-navigation';

export const DELETE_PET_DESCRIPTION = 'Esta ação não pode ser desfeita.';
export const DELETE_PET_CONFIRM = 'Excluir';

export function deletePetTitle(name: string): string {
  return `Excluir ${name}?`;
}

type UseDeletePetParams = {
  petId: string;
  // O pet deixou de existir (excluído agora ou antes): a página volta para a lista com o aviso
  onDeleted: (notice: string) => void;
};

export function useDeletePet({ petId, onDeleted }: UseDeletePetParams) {
  const mutation = useDeletePetMutation();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Dois cliques no mesmo lote: o ref bloqueia o segundo antes de a mutation ficar pendente
  const isSubmittingRef = useRef(false);

  const requestDelete = (): void => {
    setError(null);
    setIsConfirmOpen(true);
  };

  const cancel = (): void => setIsConfirmOpen(false);

  const confirm = async (): Promise<void> => {
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    try {
      await mutation.mutateAsync(petId);
      onDeleted(PET_DELETED_NOTICE);
    } catch (failure) {
      if (hasApiErrorCode(failure, PET_NOT_FOUND)) {
        // Já não existia: para o tutor, o resultado é o mesmo
        onDeleted(PET_NOT_FOUND_NOTICE);
      } else {
        // 409 PET_HAS_APPOINTMENTS e outros: a mensagem do backend, o pet continua
        setError(getErrorMessageWithRetry(failure));
      }
    } finally {
      isSubmittingRef.current = false;
      setIsConfirmOpen(false);
    }
  };

  return {
    isConfirmOpen,
    error,
    isDeleting: mutation.isPending,
    requestDelete,
    cancel,
    confirm: () => void confirm(),
  };
}

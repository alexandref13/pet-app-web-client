import type { QueryClient } from '@tanstack/react-query';

import { meKeys } from '@/data/queries/me-keys';

import { petsKeys } from '@/data/queries/pets-keys';
import { removeDetailWhenUnobserved } from './remove-detail-when-unobserved';

// O pet sumiu (excluído em outra aba/aparelho): lista e pet_ids do /me estão desatualizados
export function invalidatePetsAndMe(queryClient: QueryClient): void {
  void queryClient.invalidateQueries({ queryKey: petsKeys.list() });
  void queryClient.invalidateQueries({ queryKey: meKeys.all });
}

// PUT/DELETE → 404 PET_NOT_FOUND: tira o detalhe (quando a página sair) e rebusca lista e /me
export function handlePetNotFound(queryClient: QueryClient, petId: string): void {
  removeDetailWhenUnobserved(queryClient, petId);
  invalidatePetsAndMe(queryClient);
}

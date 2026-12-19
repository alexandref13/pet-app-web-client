import { getErrorMessage } from '@/shared/helpers/get-error-message';

import { usePetsQuery } from '../data/queries/use-pets-query';
import { toPetCardView, type PetCardView } from '../service/pet-labels';

export const LOADING_PETS_LABEL = 'Carregando pets';
export const EMPTY_PETS_TITLE = 'Nenhum pet cadastrado';
export const EMPTY_PETS_DESCRIPTION = 'Cadastre seu primeiro pet para agendar serviços.';

// Lista "Meus pets" na ordem da API (por nome)
export function usePets() {
  const query = usePetsQuery();
  const items = query.data?.items;
  const cards: PetCardView[] | null = items ? items.map(toPetCardView) : null;

  return {
    cards,
    isLoading: query.isPending,
    // Erro só sem dados: um refetch em segundo plano que falha mantém a lista na tela
    isError: query.isError && items === undefined,
    errorMessage: getErrorMessage(query.error),
    retry: () => void query.refetch(),
  };
}

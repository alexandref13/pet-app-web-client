import { useMemo } from 'react';

import { usePetsQuery } from '@/data/queries/use-pets-query';
import { getErrorMessage } from '@/shared/helpers/get-error-message';

import { toPetsSummaryView } from '../service/pets-summary-view';

// "Meus pets" do Início (WC-012): a mesma lista de "Meus pets" (GET /me/pets, mesmo hook), sem requisição própria
export function usePetsSummary() {
  const query = usePetsQuery();
  const items = query.data?.items;
  const view = useMemo(() => (items ? toPetsSummaryView(items) : null), [items]);

  return {
    view,
    isLoading: query.isPending,
    // Erro só sem dados: uma recarga que falha mantém o resumo
    isError: query.isError && items === undefined,
    errorMessage: getErrorMessage(query.error),
    retry: () => void query.refetch(),
  };
}

export type PetsSummaryController = ReturnType<typeof usePetsSummary>;

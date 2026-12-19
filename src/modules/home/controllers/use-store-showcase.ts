import { useMemo } from 'react';

import type { StoreListParams } from '@/data/models/store';
import { useStoresQuery } from '@/data/queries/use-stores-query';
import { getErrorMessage } from '@/shared/helpers/get-error-message';
import { toStoreCardView } from '@/shared/utils/store-card-view';

// A 1ª página de Explorar sem busca (mesma chave de cache: abrir Explorar depois não pede de novo)
export const SHOWCASE_PARAMS: StoreListParams = { offer: 'services', q: '', page: 0 };
// Quantas lojas a vitrine mostra (o resto fica em "Ver todos")
export const SHOWCASE_LIMIT = 6;

// Vitrine "Pet shops" do Início (WC-012), para todos (GET /stores é público)
export function useStoreShowcase() {
  const query = useStoresQuery(SHOWCASE_PARAMS);
  const items = query.data?.items;
  const cards = useMemo(() => (items ? items.slice(0, SHOWCASE_LIMIT).map(toStoreCardView) : null), [items]);

  return {
    cards,
    isLoading: query.isPending,
    isError: query.isError && items === undefined,
    errorMessage: getErrorMessage(query.error),
    isEmpty: cards !== null && cards.length === 0,
    retry: () => void query.refetch(),
  };
}

export type StoreShowcaseController = ReturnType<typeof useStoreShowcase>;

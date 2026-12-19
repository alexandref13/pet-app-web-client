import { useMemo, useState } from 'react';

import { bookingPath } from '@/navigation/paths';
import { getErrorMessage } from '@/shared/helpers/get-error-message';
import { hasApiErrorCode, STORE_NOT_FOUND } from '@/shared/helpers/has-api-error-code';

import type { StoreService } from '../data/models/store';
import { useStoreServicesQuery } from '../data/queries/use-store-services-query';
import { servicesSummary, toServiceRowView } from '../service/service-formatters';

// O catálogo pode mudar entre páginas (paginação por offset): o mesmo serviço não aparece duas vezes
function dedupeById(services: StoreService[]): StoreService[] {
  const seen = new Set<string>();
  return services.filter((service) => {
    if (seen.has(service.id)) return false;
    seen.add(service.id);
    return true;
  });
}

// Serviços da loja (porta do use-store-services do mobile): "Mostrar mais" no lugar da rolagem infinita, lista em
// cache mantida quando a recarga ou a próxima página falham. enabled vem do perfil (offers.services).
export function useStoreServices(storeId: string, enabled: boolean) {
  const query = useStoreServicesQuery(storeId, enabled);
  const { data, error } = query;
  const hasNoData = data === undefined;

  const items = useMemo(
    () =>
      dedupeById((data?.pages ?? []).flatMap((page) => page.items)).map((service) =>
        toServiceRowView(service, bookingPath(storeId, service.id)),
      ),
    [data, storeId],
  );

  const isStoreNotFound = hasNoData && query.isError && hasApiErrorCode(error, STORE_NOT_FOUND);
  const isError = hasNoData && query.isError && !isStoreNotFound;
  const isEmpty = !hasNoData && items.length === 0;
  const isLoadMoreError = query.isFetchNextPageError;

  // Anunciado (role="status") só quando uma página é aplicada: enquanto a próxima chega, fica o último texto
  const [summary, setSummary] = useState<string | null>(null);
  const nextSummary = hasNoData || isEmpty ? null : servicesSummary(items.length);
  if (!hasNoData && nextSummary !== summary) setSummary(nextSummary);

  return {
    items,
    summary,
    isLoading: enabled && hasNoData && query.isPending,
    isError,
    isStoreNotFound,
    errorMessage: isError || isLoadMoreError ? getErrorMessage(error) : undefined,
    isEmpty,
    hasMore: !isEmpty && query.hasNextPage,
    isLoadingMore: query.isFetchingNextPage,
    isLoadMoreError,
    retry: () => void query.refetch(),
    // Não pede outra página com requisição em andamento (clique duplo, recarga em segundo plano)
    loadMore: () => {
      if (query.hasNextPage && !query.isFetching) void query.fetchNextPage({ cancelRefetch: false });
    },
    retryLoadMore: () => {
      if (!query.isFetching) void query.fetchNextPage({ cancelRefetch: false });
    },
  };
}

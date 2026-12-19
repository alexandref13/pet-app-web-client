import type { InfiniteData, QueryClient, QueryKey, QueryState } from '@tanstack/react-query';

import type { StoreProfile, StoreService, StoreServicePage } from '@/data/models/store';
import { FRESHNESS } from '@/data/queries/query-freshness';
import { storesKeys } from '@/data/queries/stores-keys';

// Serviço já carregado pelo perfil da loja (WC-004), para o agendamento não pedir a lista de novo. O perfil lê os
// serviços em páginas de 20 (storesKeys.services) e o nome da loja vem do detalhe (storesKeys.detail): o mesmo objeto
// de GET /stores/{id}/services, com a mesma regra de portes. Só vale com as duas entradas confiáveis: sucesso, sem fetch
// em voo, não invalidadas e dentro da janela do catálogo (5 min)
export type CachedStoreService = { service: StoreService; storeName: string; dataUpdatedAt: number };

function readFresh<T>(queryClient: QueryClient, key: QueryKey): QueryState<T> | undefined {
  const state = queryClient.getQueryState<T>(key);
  if (!state || state.status !== 'success' || state.fetchStatus !== 'idle' || state.isInvalidated) return undefined;
  if (state.data === undefined || Date.now() - state.dataUpdatedAt >= FRESHNESS.catalog) return undefined;
  return state;
}

export function findInFreshStoreServices(
  queryClient: QueryClient,
  storeId: string,
  serviceId: string,
): CachedStoreService | undefined {
  const profile = readFresh<StoreProfile>(queryClient, storesKeys.detail(storeId));
  const services = readFresh<InfiniteData<StoreServicePage>>(queryClient, storesKeys.services(storeId));
  if (!profile?.data || !services?.data) return undefined;
  for (const page of services.data.pages) {
    const service = page.items.find((item) => item.id === serviceId);
    // A idade é a da entrada mais velha: o seed não pode parecer mais fresco que a parte mais antiga dele
    if (service) {
      return {
        service,
        storeName: profile.data.name,
        dataUpdatedAt: Math.min(profile.dataUpdatedAt, services.dataUpdatedAt),
      };
    }
  }
  return undefined;
}

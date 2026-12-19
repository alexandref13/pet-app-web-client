import type { StoreListParams } from '@/data/models/store';

// Listas por oferta/termo/página; detalhe por id (perfil da loja, WC-004) e os serviços dela debaixo do detalhe
export const storesKeys = {
  all: ['stores'] as const,
  lists: () => [...storesKeys.all, 'list'] as const,
  list: (params: StoreListParams) => [...storesKeys.lists(), params] as const,
  details: () => [...storesKeys.all, 'detail'] as const,
  detail: (id: string) => [...storesKeys.details(), id] as const,
  services: (storeId: string) => [...storesKeys.detail(storeId), 'services'] as const,
};

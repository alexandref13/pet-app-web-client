import type { StoreListParams } from '../models/store';

// Listas por oferta/termo/página; detalhe por id (perfil da loja, WC-004)
export const storesKeys = {
  all: ['stores'] as const,
  lists: () => [...storesKeys.all, 'list'] as const,
  list: (params: StoreListParams) => [...storesKeys.lists(), params] as const,
  details: () => [...storesKeys.all, 'detail'] as const,
  detail: (id: string) => [...storesKeys.details(), id] as const,
};

import { httpClient } from '@/data/datasource/http-client';

import type {
  StoreListQueryDto,
  StorePageDto,
  StoreProfileDto,
  StoreServiceListQueryDto,
  StoreServicePageDto,
} from '@/data/dtos/store-dto';
import type { StoreListParams } from '@/data/models/store';

const STORES_PATH = '/stores';
export const STORES_PAGE_SIZE = 20;
export const STORE_SERVICES_PAGE_SIZE = 20;

// O id vai codificado: nunca vira outro segmento da URL
function storePath(storeId: string): string {
  return `${STORES_PATH}/${encodeURIComponent(storeId)}`;
}

// GET /stores* é público: o http-client não exige sessão (public-routes.ts) e o backend ignora o token
export const storesDatasource = {
  async list({ offer, q, page }: StoreListParams): Promise<StorePageDto> {
    const params: StoreListQueryDto = { offers: offer, page, size: STORES_PAGE_SIZE };
    if (q !== '') params.q = q;
    const response = await httpClient.get<StorePageDto>(STORES_PATH, { params });
    return response.data;
  },

  async get(storeId: string): Promise<StoreProfileDto> {
    const response = await httpClient.get<StoreProfileDto>(storePath(storeId));
    return response.data;
  },

  // Sem q: a busca de serviços fica fora do perfil (WC-004)
  async listServices(storeId: string, page: number): Promise<StoreServicePageDto> {
    const params: StoreServiceListQueryDto = { page, size: STORE_SERVICES_PAGE_SIZE };
    const response = await httpClient.get<StoreServicePageDto>(`${storePath(storeId)}/services`, { params });
    return response.data;
  },
};

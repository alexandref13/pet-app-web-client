import { httpClient } from '@/data/datasource/http-client';

import type { StoreListQueryDto, StorePageDto } from '../dtos/store-dto';
import type { StoreListParams } from '../models/store';

const STORES_PATH = '/stores';
export const STORES_PAGE_SIZE = 20;

// GET /stores é público: o http-client não exige sessão (public-routes.ts) e o backend ignora o token
export const storesDatasource = {
  async list({ offer, q, page }: StoreListParams): Promise<StorePageDto> {
    const params: StoreListQueryDto = { offers: offer, page, size: STORES_PAGE_SIZE };
    if (q !== '') params.q = q;
    const response = await httpClient.get<StorePageDto>(STORES_PATH, { params });
    return response.data;
  },
};

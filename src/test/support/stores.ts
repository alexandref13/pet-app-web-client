import type { StoreDto, StorePageDto } from '@/modules/stores/data/dtos/store-dto';

// Lojas fictícias no formato do contrato (../backend/docs/api/stores.md#get-stores)
export const STORE_ID = '5e110000-0000-4000-8000-000000000001';
export const OTHER_STORE_ID = '5e110000-0000-4000-8000-000000000003';
export const STORE_PHOTO_URL = 'http://localhost:8080/images/387f39a7-0f4e-42a4-ab49-f60c8a069ed7';
// O que a página usa (toImageUrl passa a foto pelo proxy /api da mesma origem)
export const STORE_PHOTO_SRC = '/api/images/387f39a7-0f4e-42a4-ab49-f60c8a069ed7';

export const storeDto: StoreDto = {
  id: STORE_ID,
  name: 'Loja Demo Pet App',
  image_url: STORE_PHOTO_URL,
  address: {
    zip_code: '01310100',
    street: 'Avenida Paulista',
    number: '1000',
    complement: 'Loja 3',
    neighborhood: 'Bela Vista',
    city: 'São Paulo',
    state: 'SP',
  },
};

export const otherStoreDto: StoreDto = { id: OTHER_STORE_ID, name: 'Empório Felino', image_url: null, address: null };

// Lojas numeradas (ids UUID distintos) para páginas cheias
export function makeStoreDto(index: number): StoreDto {
  const suffix = String(index).padStart(12, '0');
  return { ...otherStoreDto, id: `7a220000-0000-4000-8000-${suffix}`, name: `Pet Shop ${index}` };
}

type PageOptions = { items: StoreDto[]; page?: number; totalItems?: number; totalPages?: number };

export function storePageDto({ items, page = 0, totalItems = items.length, totalPages }: PageOptions): StorePageDto {
  return {
    items,
    page,
    size: 20,
    total_items: totalItems,
    total_pages: totalPages ?? (totalItems === 0 ? 0 : Math.ceil(totalItems / 20)),
  };
}

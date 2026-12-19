import type {
  StoreDto,
  StorePageDto,
  StoreProfileDto,
  StoreServiceDto,
  StoreServicePageDto,
} from '@/modules/stores/data/dtos/store-dto';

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

// Perfil da loja do seed (../backend/docs/api/stores.md#get-storesstore_id), com serviços e produtos
export const storeProfileDto: StoreProfileDto = {
  ...storeDto,
  phone: '1133334444',
  whatsapp: '11999998888',
  social: {
    instagram: { handle: 'lojademo', url: 'https://www.instagram.com/lojademo' },
    tiktok: { handle: 'lojademo', url: 'https://www.tiktok.com/@lojademo' },
    facebook: { url: 'https://www.facebook.com/lojademo' },
    website: { url: 'https://lojademo.example/' },
  },
  offers: { products: true, services: true },
};

// Sem contato nenhum (todas as chaves presentes, valores null) e sem foto/endereço
export const bareStoreProfileDto: StoreProfileDto = {
  ...otherStoreDto,
  phone: null,
  whatsapp: null,
  social: { instagram: null, tiktok: null, facebook: null, website: null },
  offers: { products: false, services: true },
};

export const SERVICE_ID = 'c4a10000-0000-4000-8000-000000000001';
export const SERVICE_PHOTO_URL = 'http://localhost:8080/images/9b1f0c2e-3a4d-4e5f-8a6b-7c8d9e0f1a2b';

// Serviço no formato de ../backend/docs/api/services.md
export const serviceDto: StoreServiceDto = {
  id: SERVICE_ID,
  store: { id: STORE_ID, name: 'Loja Demo Pet App' },
  type: 'BATH',
  name: 'Banho',
  description: 'Banho com secagem e perfume.',
  price_cents: 5490,
  currency: 'BRL',
  duration_minutes: 45,
  available_weekdays: null,
  accepted_sizes: ['SMALL', 'MID', 'BIG'],
  image_url: null,
  photo_image_id: null,
  created_at: '2026-11-20T12:00:00Z',
};

// Serviços numerados (ids UUID distintos) para páginas cheias
export function makeServiceDto(index: number): StoreServiceDto {
  const suffix = String(index).padStart(12, '0');
  return { ...serviceDto, id: `c4a20000-0000-4000-8000-${suffix}`, name: `Serviço ${index}` };
}

type ServicePageOptions = { items: StoreServiceDto[]; page?: number; totalItems?: number; totalPages?: number };

export function servicePageDto({
  items,
  page = 0,
  totalItems = items.length,
  totalPages,
}: ServicePageOptions): StoreServicePageDto {
  return {
    items,
    page,
    size: 20,
    total_items: totalItems,
    total_pages: totalPages ?? (totalItems === 0 ? 0 : Math.ceil(totalItems / 20)),
  };
}

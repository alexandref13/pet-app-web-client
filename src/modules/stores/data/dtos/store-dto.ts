// Contrato: ../backend/docs/api/stores.md#get-stores (API-012/013/017)
export type StoreAddressDto = {
  zip_code: string;
  street: string;
  number: string;
  complement: string | null;
  neighborhood: string;
  city: string;
  state: string;
};

export type StoreDto = {
  id: string;
  name: string;
  image_url: string | null;
  address: StoreAddressDto | null;
};

export type StorePageDto = {
  items: StoreDto[];
  page: number;
  size: number;
  total_items: number;
  total_pages: number;
};

export type StoreListQueryDto = {
  offers: 'services' | 'products';
  // Omitido quando vazio (o backend trata em branco como "sem filtro", mas a chave do cache fica igual)
  q?: string;
  page: number;
  size: number;
};

// Perfil público de uma loja: ../backend/docs/api/stores.md#get-storesstore_id (API-017)
export type StoreHandleLinkDto = { handle: string; url: string };
export type StoreUrlLinkDto = { url: string };

export type StoreProfileDto = StoreDto & {
  phone: string | null;
  whatsapp: string | null;
  social: {
    instagram: StoreHandleLinkDto | null;
    tiktok: StoreHandleLinkDto | null;
    facebook: StoreUrlLinkDto | null;
    website: StoreUrlLinkDto | null;
  };
  offers: { products: boolean; services: boolean };
};

// Serviços ativos da loja: ../backend/docs/api/services.md#get-storesstore_idservices (API-013/009/032)
export type StoreServiceDto = {
  id: string;
  store: { id: string; name: string };
  type: string;
  name: string;
  description: string | null;
  price_cents: number;
  currency: string;
  duration_minutes: number;
  available_weekdays: string[] | null;
  accepted_sizes: string[];
  image_url: string | null;
  photo_image_id: string | null;
  created_at: string;
};

export type StoreServicePageDto = {
  items: StoreServiceDto[];
  page: number;
  size: number;
  total_items: number;
  total_pages: number;
};

export type StoreServiceListQueryDto = {
  page: number;
  size: number;
};

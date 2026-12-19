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

// O que a lista mostra do endereço ("Bairro, Cidade/UF"); o perfil da loja (WC-004) usa o endereço completo
export type StoreAddress = {
  neighborhood: string;
  city: string;
  state: string;
};

export type Store = {
  id: string;
  name: string;
  // URL da foto da loja (null sem foto)
  imageUrl: string | null;
  // null quando a loja não informou (ou veio incompleto)
  address: StoreAddress | null;
};

export type StoreOffer = 'services' | 'products';

export type StoreListParams = {
  offer: StoreOffer;
  // Termo já aparado ('' = sem filtro)
  q: string;
  // 0-based (a URL é 1-based)
  page: number;
};

export type StorePage = {
  items: Store[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
};

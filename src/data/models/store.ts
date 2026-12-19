import type { PetSize } from '@/data/models/pet-size';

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

// Endereço completo do perfil da loja (tudo ou nada; o complemento em branco vira null)
export type StoreProfileAddress = StoreAddress & {
  zipCode: string;
  street: string;
  number: string;
  complement: string | null;
};

export type StoreHandleLink = { handle: string; url: string };
export type StoreUrlLink = { url: string };

// Cada contato inválido (telefone fora do formato, URL que não é http(s), handle vazio) vira null
export type StoreSocial = {
  instagram: StoreHandleLink | null;
  tiktok: StoreHandleLink | null;
  facebook: StoreUrlLink | null;
  website: StoreUrlLink | null;
};

export type StoreOffers = { products: boolean; services: boolean };

export type StoreProfile = {
  id: string;
  name: string;
  imageUrl: string | null;
  address: StoreProfileAddress | null;
  // Só dígitos, DDD + 8/9 dígitos
  phone: string | null;
  whatsapp: string | null;
  social: StoreSocial;
  offers: StoreOffers;
};

export type StoreService = {
  id: string;
  // Código do backend (BATH, GROOMING…); desconhecido vira "Outro" na tela
  type: string;
  name: string;
  priceCents: number;
  durationMinutes: number;
  // Só os portes conhecidos, de pequeno a grande (vazio = nenhum conhecido)
  acceptedSizes: PetSize[];
  imageUrl: string | null;
};

export type StoreServicePage = {
  items: StoreService[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
};

import { ApiError, INVALID_RESPONSE } from '@/data/datasource/api-error';
import { UNKNOWN_ERROR_MESSAGE } from '@/data/datasource/to-api-error';
import { isPetSize, PET_SIZES, sortPetSizes, type PetSize } from '@/data/models/pet-size';
import { toImageUrl } from '@/data/repository/image-url';

import { storesDatasource } from '@/data/datasource/stores-datasource';
import type { StoreDto, StorePageDto, StoreProfileDto, StoreServiceDto, StoreServicePageDto } from '@/data/dtos/store-dto';
import type {
  Store,
  StoreAddress,
  StoreHandleLink,
  StoreListParams,
  StoreOffers,
  StorePage,
  StoreProfile,
  StoreProfileAddress,
  StoreService,
  StoreServicePage,
  StoreSocial,
  StoreUrlLink,
} from '@/data/models/store';

// Telefone da loja: só dígitos, DDD + 8/9 dígitos (mesma regra do telefone do usuário)
const PHONE_PATTERN = /^\d{10,11}$/;
// Só http(s) vira href: nunca outro esquema vindo da API
const HTTP_URL_PATTERN = /^https?:\/\//i;

function invalidResponse(): ApiError {
  return new ApiError({ status: null, code: INVALID_RESPONSE, message: UNKNOWN_ERROR_MESSAGE });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFilled(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

// Exibição tolerante: só entra com bairro, cidade e UF preenchidos (tudo ou nada), senão "Endereço não informado"
export function toStoreAddress(value: unknown): StoreAddress | null {
  if (!isRecord(value)) return null;
  const { neighborhood, city, state } = value;
  if (!isFilled(neighborhood) || !isFilled(city) || !isFilled(state)) return null;
  return { neighborhood, city, state };
}

// Falha fechado: loja sem id ou nome não vira cartão sem identificação
export function toStore(dto: StoreDto): Store {
  if (!isRecord(dto) || !isFilled(dto.id) || !isFilled(dto.name)) throw invalidResponse();
  const imageUrl: unknown = dto.image_url;
  return {
    id: dto.id,
    name: dto.name,
    imageUrl: isFilled(imageUrl) ? toImageUrl(imageUrl) : null,
    address: toStoreAddress(dto.address),
  };
}

// Página do backend (lojas ou serviços): contadores inteiros não negativos, senão INVALID_RESPONSE
function toPageOf<Dto, Item>(dto: unknown, toItem: (item: Dto) => Item) {
  if (!isRecord(dto) || !Array.isArray(dto.items)) throw invalidResponse();
  const { page, size, total_items: totalItems, total_pages: totalPages } = dto;
  if (!isCount(page) || !isCount(size) || !isCount(totalItems) || !isCount(totalPages)) throw invalidResponse();
  return { items: (dto.items as Dto[]).map(toItem), page, size, totalItems, totalPages };
}

export function toStorePage(dto: StorePageDto): StorePage {
  return toPageOf(dto, toStore);
}

// Perfil (MOB-017): endereço completo tudo ou nada (complemento em branco → null)
export function toStoreProfileAddress(value: unknown): StoreProfileAddress | null {
  if (!isRecord(value)) return null;
  const { zip_code: zipCode, street, number, complement } = value;
  const place = toStoreAddress(value);
  if (!place || !isFilled(zipCode) || !isFilled(street) || !isFilled(number)) return null;
  return { ...place, zipCode, street, number, complement: isFilled(complement) ? complement : null };
}

// Contatos tolerantes: o inválido some sem derrubar a página
function toPhone(value: unknown): string | null {
  return typeof value === 'string' && PHONE_PATTERN.test(value) ? value : null;
}

function toUrlLink(value: unknown): StoreUrlLink | null {
  if (!isRecord(value) || typeof value.url !== 'string' || !HTTP_URL_PATTERN.test(value.url)) return null;
  return { url: value.url };
}

function toHandleLink(value: unknown): StoreHandleLink | null {
  const link = toUrlLink(value);
  if (!link || !isRecord(value) || !isFilled(value.handle)) return null;
  return { handle: value.handle, url: link.url };
}

function toSocial(value: unknown): StoreSocial {
  const social = isRecord(value) ? value : {};
  return {
    instagram: toHandleLink(social.instagram),
    tiktok: toHandleLink(social.tiktok),
    facebook: toUrlLink(social.facebook),
    website: toUrlLink(social.website),
  };
}

// offers comanda a tela (pedir ou não os serviços): sem os dois booleanos a resposta é inválida
function toOffers(value: unknown): StoreOffers {
  if (!isRecord(value) || typeof value.products !== 'boolean' || typeof value.services !== 'boolean') {
    throw invalidResponse();
  }
  return { products: value.products, services: value.services };
}

// Falha fechado em id, nome e offers (um corpo antigo só com { id, name } é inválido); o resto é tolerante
export function toStoreProfile(dto: StoreProfileDto): StoreProfile {
  if (!isRecord(dto) || !isFilled(dto.id) || !isFilled(dto.name)) throw invalidResponse();
  const imageUrl: unknown = dto.image_url;
  return {
    id: dto.id,
    name: dto.name,
    imageUrl: isFilled(imageUrl) ? toImageUrl(imageUrl) : null,
    address: toStoreProfileAddress(dto.address),
    phone: toPhone(dto.phone),
    whatsapp: toPhone(dto.whatsapp),
    social: toSocial(dto.social),
    offers: toOffers(dto.offers),
  };
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

// accepted_sizes (API-032): ausente/null = todos (backend antigo); [] ou não-lista = inválido; desconhecidos saem
function toAcceptedSizes(value: unknown): PetSize[] {
  if (value === undefined || value === null) return [...PET_SIZES];
  if (!Array.isArray(value) || value.length === 0) throw invalidResponse();
  return sortPetSizes(value.filter(isPetSize));
}

// Serviço: preço e duração inteiros positivos; id, nome e tipo em texto (o tipo desconhecido vira "Outro" na tela)
export function toStoreService(dto: StoreServiceDto): StoreService {
  if (!isRecord(dto) || !isFilled(dto.id) || !isFilled(dto.name) || typeof dto.type !== 'string') {
    throw invalidResponse();
  }
  const { price_cents: priceCents, duration_minutes: durationMinutes } = dto;
  if (!isPositiveInteger(priceCents) || !isPositiveInteger(durationMinutes)) throw invalidResponse();
  const imageUrl: unknown = dto.image_url;
  return {
    id: dto.id,
    type: dto.type,
    name: dto.name,
    priceCents,
    durationMinutes,
    acceptedSizes: toAcceptedSizes(dto.accepted_sizes),
    imageUrl: isFilled(imageUrl) ? toImageUrl(imageUrl) : null,
  };
}

export function toStoreServicePage(dto: StoreServicePageDto): StoreServicePage {
  return toPageOf(dto, toStoreService);
}

export const storesRepository = {
  async list(params: StoreListParams): Promise<StorePage> {
    return toStorePage(await storesDatasource.list(params));
  },

  async get(storeId: string): Promise<StoreProfile> {
    return toStoreProfile(await storesDatasource.get(storeId));
  },

  async listServices(storeId: string, page: number): Promise<StoreServicePage> {
    return toStoreServicePage(await storesDatasource.listServices(storeId, page));
  },
};

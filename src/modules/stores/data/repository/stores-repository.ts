import { ApiError, INVALID_RESPONSE } from '@/data/datasource/api-error';
import { UNKNOWN_ERROR_MESSAGE } from '@/data/datasource/to-api-error';
import { toImageUrl } from '@/data/repository/image-url';

import { storesDatasource } from '../datasource/stores-datasource';
import type { StoreDto, StorePageDto } from '../dtos/store-dto';
import type { Store, StoreAddress, StoreListParams, StorePage } from '../models/store';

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

export function toStorePage(dto: StorePageDto): StorePage {
  if (!isRecord(dto) || !Array.isArray(dto.items)) throw invalidResponse();
  const { page, size, total_items: totalItems, total_pages: totalPages } = dto;
  if (!isCount(page) || !isCount(size) || !isCount(totalItems) || !isCount(totalPages)) throw invalidResponse();
  return { items: dto.items.map(toStore), page, size, totalItems, totalPages };
}

export const storesRepository = {
  async list(params: StoreListParams): Promise<StorePage> {
    return toStorePage(await storesDatasource.list(params));
  },
};

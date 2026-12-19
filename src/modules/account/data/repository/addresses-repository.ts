import { ApiError, INVALID_RESPONSE } from '@/data/datasource/api-error';
import { UNKNOWN_ERROR_MESSAGE } from '@/data/datasource/to-api-error';

import { addressesDatasource } from '../datasource/addresses-datasource';
import type { UserAddressDto, UserAddressRequestDto } from '../dtos/address-dto';
import type { AddressInput, UserAddress } from '../models/address';

function invalidResponse(): ApiError {
  return new ApiError({ status: null, code: INVALID_RESPONSE, message: UNKNOWN_ERROR_MESSAGE });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function blankToNull(value: string | null | undefined): string | null {
  return value?.trim() ? value : null;
}

// Falha fechado: corpo que não é objeto (ou sem id) nunca vira um endereço vazio
export function toUserAddress(dto: UserAddressDto): UserAddress {
  if (!isRecord(dto) || typeof dto.id !== 'string') throw invalidResponse();
  return {
    id: dto.id,
    label: blankToNull(dto.label),
    zipCode: dto.zip_code,
    street: dto.street,
    number: dto.number,
    complement: blankToNull(dto.complement),
    neighborhood: dto.neighborhood,
    city: dto.city,
    state: dto.state,
    isDefault: dto.is_default === true,
    createdAt: dto.created_at,
  };
}

export function toUserAddressList(dto: UserAddressDto[]): UserAddress[] {
  if (!Array.isArray(dto)) throw invalidResponse();
  return dto.map(toUserAddress);
}

// Todas as chaves do endereço (PUT de substituição total); is_default só quando definido (cadastro)
export function toUserAddressRequestDto(input: AddressInput): UserAddressRequestDto {
  return {
    label: input.label,
    zip_code: input.zipCode,
    street: input.street,
    number: input.number,
    complement: input.complement,
    neighborhood: input.neighborhood,
    city: input.city,
    state: input.state,
    ...(input.isDefault === undefined ? {} : { is_default: input.isDefault }),
  };
}

export const addressesRepository = {
  async list(): Promise<UserAddress[]> {
    return toUserAddressList(await addressesDatasource.list());
  },

  async create(input: AddressInput): Promise<UserAddress> {
    return toUserAddress(await addressesDatasource.create(toUserAddressRequestDto(input)));
  },

  // O PUT ignora is_default: nunca é enviado na edição
  async update(id: string, input: AddressInput): Promise<UserAddress> {
    return toUserAddress(await addressesDatasource.update(id, toUserAddressRequestDto({ ...input, isDefault: undefined })));
  },

  setDefault(id: string): Promise<void> {
    return addressesDatasource.setDefault(id);
  },

  remove(id: string): Promise<void> {
    return addressesDatasource.remove(id);
  },
};

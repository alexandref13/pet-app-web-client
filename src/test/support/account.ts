import { ApiError } from '@/data/datasource/api-error';
import type { UserAddressDto } from '@/modules/account/data/dtos/address-dto';
import type { UserAddress } from '@/modules/account/data/models/address';
import { toUserAddress } from '@/modules/account/data/repository/addresses-repository';

// Endereços fictícios no formato do contrato (../backend/docs/api/addresses.md)
export const ADDRESS_ID = '6c1d2e3f-4a5b-4c6d-8e7f-9a0b1c2d3e4f';
export const OTHER_ADDRESS_ID = 'd4e5f6a7-b8c9-4d0e-9f1a-2b3c4d5e6f70';

export const defaultAddressDto: UserAddressDto = {
  id: ADDRESS_ID,
  label: 'Casa',
  zip_code: '01310100',
  street: 'Avenida Paulista',
  number: '1000',
  complement: 'Apto 12',
  neighborhood: 'Bela Vista',
  city: 'São Paulo',
  state: 'SP',
  is_default: true,
  created_at: '2026-11-01T10:00:00Z',
};

export const otherAddressDto: UserAddressDto = {
  id: OTHER_ADDRESS_ID,
  label: null,
  zip_code: '20040002',
  street: 'Rua da Assembleia',
  number: '10',
  complement: null,
  neighborhood: 'Centro',
  city: 'Rio de Janeiro',
  state: 'RJ',
  is_default: false,
  created_at: '2026-11-05T10:00:00Z',
};

export const defaultAddress: UserAddress = toUserAddress(defaultAddressDto);
export const otherAddress: UserAddress = toUserAddress(otherAddressDto);

// n endereços (o primeiro é o padrão), ids no formato UUID
export function addressDtos(count: number): UserAddressDto[] {
  return Array.from({ length: count }, (_, index) => ({
    ...otherAddressDto,
    id: `${String(index).padStart(8, '0')}-4a5b-4c6d-8e7f-9a0b1c2d3e4f`,
    label: `Endereço ${index + 1}`,
    is_default: index === 0,
  }));
}

export function addressNotFoundError(): ApiError {
  return new ApiError({ status: 404, code: 'ADDRESS_NOT_FOUND', message: 'Endereço não encontrado.' });
}

export function addressLimitError(): ApiError {
  return new ApiError({ status: 409, code: 'ADDRESS_LIMIT_REACHED', message: 'Você pode cadastrar até 10 endereços.' });
}

export function validationError(details: { field: string; message: string }[]): ApiError {
  return new ApiError({ status: 422, code: 'VALIDATION_ERROR', message: 'Dados inválidos.', details });
}

export function serviceUnavailableError(): ApiError {
  return new ApiError({
    status: 503,
    code: 'SERVICE_UNAVAILABLE',
    message: 'Serviço indisponível no momento.',
    retryAfterSeconds: 1,
  });
}

export function tooManyRequestsError(): ApiError {
  return new ApiError({
    status: 429,
    code: 'TOO_MANY_REQUESTS',
    message: 'Muitas tentativas.',
    retryAfterSeconds: 900,
  });
}

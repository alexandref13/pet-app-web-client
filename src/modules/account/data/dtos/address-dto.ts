import type { AddressDto } from '@/data/dtos/me-dto';

// Contrato: ../backend/docs/api/addresses.md
export type UserAddressDto = AddressDto & {
  id: string;
  label: string | null;
  is_default: boolean;
  created_at: string;
};

// POST/PUT /me/addresses (is_default só vale no POST; o PUT ignora)
export type UserAddressRequestDto = AddressDto & {
  label: string | null;
  is_default?: boolean;
};

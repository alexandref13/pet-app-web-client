import type { Address } from '@/data/models/user';

export type UserAddress = Address & {
  id: string;
  label: string | null;
  isDefault: boolean;
  createdAt: string;
};

export type AddressInput = Address & {
  label: string | null;
  // Só no cadastro (POST); na edição o padrão muda por "Tornar padrão"
  isDefault?: boolean;
};

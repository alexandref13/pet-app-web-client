import type { Address } from '@/data/models/user';

export type RegisterInput = {
  name: string;
  email: string;
  // Só dígitos (DDD + número)
  phone: string;
  password: string;
  // AAAA-MM-DD ou null quando não informada
  birthDate: string | null;
  // Endereço opcional do cadastro (WC-011): null quando "Adicionar endereço" está desligado
  address: Address | null;
};

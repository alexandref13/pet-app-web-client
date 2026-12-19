import type { Address, User } from '@/data/models/user';
import { nameInitials } from '@/shared/utils/initials';
import { formatShortDate } from '@/shared/utils/iso-date';
import { formatPhone } from '@/shared/utils/phone';
import { formatZipCode } from '@/shared/utils/zip-code';

import type { UserAddress } from '../data/models/address';

export const NO_BIRTH_DATE = 'Não informada';
export const NO_ADDRESS = 'Nenhum endereço';

export type AccountView = {
  name: string;
  email: string;
  isEmailVerified: boolean;
  initials: string;
  photoUrl: string | null;
  phone: string;
  birthDate: string;
  defaultAddress: string;
  petCount: string;
};

export type AccountSummaryView = {
  name: string;
  initials: string;
  photoUrl: string | null;
  // "Cliente desde novembro de 2026" (null se a data vier fora do formato)
  memberSince: string | null;
};

export type AddressView = {
  id: string;
  title: string;
  lines: string[];
  isDefault: boolean;
  deleteDescription: string;
};

const memberSinceFormatter = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  month: 'long',
  year: 'numeric',
});

export function formatBirthDate(iso: string | null): string {
  return iso ? formatShortDate(iso) : NO_BIRTH_DATE;
}

export function formatPetCount(count: number): string {
  if (count === 0) return 'Nenhum pet';
  return count === 1 ? '1 pet' : `${count} pets`;
}

// "Rua X, 100 - Apto 4" · "Bairro, Cidade/UF" · "CEP 01310-100"
export function addressLines(address: Address): string[] {
  const complement = address.complement ? ` - ${address.complement}` : '';
  return [
    `${address.street}, ${address.number}${complement}`,
    `${address.neighborhood}, ${address.city}/${address.state}`,
    `CEP ${formatZipCode(address.zipCode)}`,
  ];
}

export function formatAddressLine(address: Address | null): string {
  return address ? addressLines(address).join(' · ') : NO_ADDRESS;
}

export function formatMemberSince(createdAt: string): string | null {
  const date = new Date(createdAt);
  return Number.isNaN(date.getTime()) ? null : `Cliente desde ${memberSinceFormatter.format(date)}`;
}

export function toAccountView(user: User): AccountView {
  return {
    name: user.name,
    email: user.email,
    isEmailVerified: user.isEmailVerified,
    initials: nameInitials(user.name),
    photoUrl: user.photoUrl,
    phone: formatPhone(user.phone),
    birthDate: formatBirthDate(user.birthDate),
    defaultAddress: formatAddressLine(user.address),
    petCount: formatPetCount(user.petIds.length),
  };
}

export function toAccountSummaryView(user: User): AccountSummaryView {
  return {
    name: user.name,
    initials: nameInitials(user.name),
    photoUrl: user.photoUrl,
    memberSince: formatMemberSince(user.createdAt),
  };
}

// Sem apelido, "Endereço N" pela posição na lista (padrão primeiro)
export function toAddressView(address: UserAddress, index: number): AddressView {
  const title = address.label ?? `Endereço ${index + 1}`;
  return {
    id: address.id,
    title,
    lines: addressLines(address),
    isDefault: address.isDefault,
    deleteDescription: address.isDefault
      ? `"${title}" é o seu endereço padrão. O endereço mais antigo passa a ser o padrão.`
      : `"${title}" será removido da sua conta.`,
  };
}

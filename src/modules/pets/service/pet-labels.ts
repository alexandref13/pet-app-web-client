import { PET_SIZE_LABELS } from '@/shared/utils/pet-sizes';

import type { Pet, PetSex } from '../data/models/pet';

import type { TriStateValue } from './pet-form-mapper';

export type PetOption<T extends string> = { value: T; label: string };

export const PET_SEX_LABELS: Record<PetSex, string> = { MALE: 'Macho', FEMALE: 'Fêmea' };
const TRI_STATE_LABELS: Record<TriStateValue, string> = { yes: 'Sim', no: 'Não', unknown: 'Não informado' };

export const NO_SPECIAL_CARE = 'Nenhum informado';
export const VACCINATED_BADGE = 'Vacinado';

export const PET_SIZE_OPTIONS = [
  { value: 'SMALL', label: PET_SIZE_LABELS.SMALL },
  { value: 'MID', label: PET_SIZE_LABELS.MID },
  { value: 'BIG', label: PET_SIZE_LABELS.BIG },
] as const satisfies readonly PetOption<string>[];

export const PET_SEX_OPTIONS = [
  { value: 'MALE', label: PET_SEX_LABELS.MALE },
  { value: 'FEMALE', label: PET_SEX_LABELS.FEMALE },
] as const satisfies readonly PetOption<string>[];

export const TRI_STATE_OPTIONS = [
  { value: 'yes', label: TRI_STATE_LABELS.yes },
  { value: 'no', label: TRI_STATE_LABELS.no },
  { value: 'unknown', label: TRI_STATE_LABELS.unknown },
] as const satisfies readonly PetOption<TriStateValue>[];

export type PetAvatarView = { photoUrl: string | null; initials: string };

export type PetCardView = PetAvatarView & {
  id: string;
  name: string;
  // "Raça · Macho"
  subtitle: string;
  sizeLabel: string;
  isVaccinated: boolean;
  // "Thor, Golden Retriever, porte grande, macho": nome do link do cartão inteiro
  accessibleName: string;
};

export type PetDetailRow = { label: string; value: string };

// stats: os cartões curtos do topo (Porte, Sexo, Castrado); details: as linhas abaixo
export type PetDetailView = PetAvatarView & { name: string; stats: PetDetailRow[]; details: PetDetailRow[] };

export function formatTriState(value: boolean | null): string {
  if (value === null) return TRI_STATE_LABELS.unknown;
  return value ? TRI_STATE_LABELS.yes : TRI_STATE_LABELS.no;
}

// Primeiras letras das duas primeiras palavras do nome ("Mel Maria" → "MM"); "?" sem letra nenhuma
export function petInitials(name: string): string {
  const letters = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0] ?? '')
    .join('');
  return letters ? letters.toLocaleUpperCase('pt-BR') : '?';
}

function toAvatarView(pet: Pet): PetAvatarView {
  return { photoUrl: pet.photoUrl, initials: petInitials(pet.name) };
}

export function toPetCardView(pet: Pet): PetCardView {
  const size = PET_SIZE_LABELS[pet.size];
  const sex = PET_SEX_LABELS[pet.sex];
  return {
    ...toAvatarView(pet),
    id: pet.id,
    name: pet.name,
    subtitle: `${pet.breed} · ${sex}`,
    sizeLabel: size,
    isVaccinated: pet.isVaccinated === true,
    accessibleName: `${pet.name}, ${pet.breed}, porte ${size.toLowerCase()}, ${sex.toLowerCase()}`,
  };
}

export function toPetDetailView(pet: Pet): PetDetailView {
  return {
    ...toAvatarView(pet),
    name: pet.name,
    stats: [
      { label: 'Porte', value: PET_SIZE_LABELS[pet.size] },
      { label: 'Sexo', value: PET_SEX_LABELS[pet.sex] },
      { label: 'Castrado', value: formatTriState(pet.isNeutered) },
    ],
    details: [
      { label: 'Raça', value: pet.breed },
      { label: 'Vacinado', value: formatTriState(pet.isVaccinated) },
      { label: 'Alergias ou cuidados especiais', value: pet.specialCare ?? NO_SPECIAL_CARE },
    ],
  };
}

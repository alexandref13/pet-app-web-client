import type { Pet } from '@/data/models/pet';
import { nameInitials } from '@/shared/utils/initials';
import { PET_SIZE_LABELS } from '@/shared/utils/pet-sizes';

// Quantos pets o resumo do Início lista (o resto fica em "Gerenciar")
export const PETS_SUMMARY_LIMIT = 3;

// Mesmo texto do mobile (home/service/greeting.ts)
export function petCountLabel(count: number): string {
  if (count === 0) return 'Você ainda não cadastrou pets';
  return count === 1 ? 'Você tem 1 pet cadastrado' : `Você tem ${count} pets cadastrados`;
}

export type PetSummaryRowView = {
  id: string;
  name: string;
  // "<Raça> · <Porte>"
  subtitle: string;
  photoUrl: string | null;
  initials: string;
};

export type PetsSummaryView = {
  countLabel: string;
  isEmpty: boolean;
  // Os primeiros PETS_SUMMARY_LIMIT, na ordem da API (por nome)
  rows: PetSummaryRowView[];
};

export function toPetsSummaryView(pets: readonly Pet[]): PetsSummaryView {
  return {
    countLabel: petCountLabel(pets.length),
    isEmpty: pets.length === 0,
    rows: pets.slice(0, PETS_SUMMARY_LIMIT).map((pet) => ({
      id: pet.id,
      name: pet.name,
      subtitle: `${pet.breed} · ${PET_SIZE_LABELS[pet.size]}`,
      photoUrl: pet.photoUrl,
      initials: nameInitials(pet.name),
    })),
  };
}

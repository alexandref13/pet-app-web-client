import { isPetSize, PET_SIZES, sortPetSizes, type PetSize } from '@/data/models/pet-size';

export const PET_SIZE_LABELS: Record<PetSize, string> = { SMALL: 'Pequeno', MID: 'Médio', BIG: 'Grande' };

export const ALL_PET_SIZES_LABEL = 'Todos os portes';

// Porte desconhecido: null
export function petSizeLabel(size: string): string | null {
  return isPetSize(size) ? PET_SIZE_LABELS[size] : null;
}

// Os três portes → "Todos os portes"; senão os nomes em ordem fixa, "Pequeno, Médio"
export function formatPetSizes(sizes: readonly PetSize[]): string {
  const sorted = sortPetSizes(sizes);
  if (sorted.length === PET_SIZES.length) return ALL_PET_SIZES_LABEL;
  return sorted.map((size) => PET_SIZE_LABELS[size]).join(', ');
}

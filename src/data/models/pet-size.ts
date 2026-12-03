// Portes de pet do backend (API-032); a mesma lista serve à agenda e aos serviços
export const PET_SIZES = ['SMALL', 'MID', 'BIG'] as const;

export type PetSize = (typeof PET_SIZES)[number];

export function isPetSize(value: unknown): value is PetSize {
  return typeof value === 'string' && (PET_SIZES as readonly string[]).includes(value);
}

// Sem repetidos, de pequeno a grande (ordem de envio e de exibição)
export function sortPetSizes(sizes: readonly PetSize[]): PetSize[] {
  return PET_SIZES.filter((size) => sizes.includes(size));
}

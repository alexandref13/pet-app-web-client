import type { PetSize } from '@/data/models/pet-size';

export type { PetSize };

export const PET_SEXES = ['MALE', 'FEMALE'] as const;

export type PetSex = (typeof PET_SEXES)[number];

export type Pet = {
  id: string;
  name: string;
  size: PetSize;
  breed: string;
  sex: PetSex;
  isVaccinated: boolean | null;
  isNeutered: boolean | null;
  specialCare: string | null;
  photoImageId: string | null;
  // URL da foto (null sem foto), já passada por toImageUrl
  photoUrl: string | null;
  createdAt: string;
  updatedAt: string;
};

// GET /me/pets: lista inteira (sem paginação) em { items }, o formato que o listSeed procura
export type PetList = { items: Pet[] };

export type PetInput = {
  name: string;
  size: PetSize;
  breed: string;
  sex: PetSex;
  isVaccinated: boolean | null;
  isNeutered: boolean | null;
  specialCare: string | null;
};

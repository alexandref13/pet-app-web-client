import type { Pet, PetInput, PetSex, PetSize } from '../data/models/pet';

export type TriStateValue = 'yes' | 'no' | 'unknown';

// Nomes = camelCase dos `field` do backend (special_care → specialCare): o 422 cai direto nos campos
export type PetFormValues = {
  name: string;
  breed: string;
  size: PetSize | '';
  sex: PetSex | '';
  isVaccinated: TriStateValue;
  isNeutered: TriStateValue;
  specialCare: string;
};

// Ordem do formulário (e do foco no primeiro campo inválido)
export const PET_FORM_FIELDS = [
  'name',
  'breed',
  'size',
  'sex',
  'isVaccinated',
  'isNeutered',
  'specialCare',
] as const satisfies readonly (keyof PetFormValues)[];

// Pet novo: Vacinado e Castrado começam em "Não informado"
export const EMPTY_PET_FORM_VALUES: PetFormValues = {
  name: '',
  breed: '',
  size: '',
  sex: '',
  isVaccinated: 'unknown',
  isNeutered: 'unknown',
  specialCare: '',
};

export function fromTriState(value: TriStateValue): boolean | null {
  if (value === 'yes') return true;
  return value === 'no' ? false : null;
}

export function toTriState(value: boolean | null): TriStateValue {
  if (value === null) return 'unknown';
  return value ? 'yes' : 'no';
}

// Chamado só depois da validação (porte e sexo obrigatórios); o fallback mantém o tipo sem `as`
export function toPetInput(values: PetFormValues): PetInput {
  return {
    name: values.name.trim(),
    breed: values.breed.trim(),
    size: values.size || 'SMALL',
    sex: values.sex || 'MALE',
    isVaccinated: fromTriState(values.isVaccinated),
    isNeutered: fromTriState(values.isNeutered),
    specialCare: values.specialCare.trim() || null,
  };
}

export function toPetFormValues(pet: Pet): PetFormValues {
  return {
    name: pet.name,
    breed: pet.breed,
    size: pet.size,
    sex: pet.sex,
    isVaccinated: toTriState(pet.isVaccinated),
    isNeutered: toTriState(pet.isNeutered),
    specialCare: pet.specialCare ?? '',
  };
}

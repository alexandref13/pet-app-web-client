// Mensagens iguais às do backend (../backend/docs/api/pets.md › Validation messages); `true` = válido
export type ValidationResult = true | string;

export const PET_NAME_MAX = 60;
export const PET_BREED_MAX = 60;
export const PET_SPECIAL_CARE_MAX = 500;

export const PET_NAME_REQUIRED = 'Informe o nome do pet.';
export const PET_NAME_TOO_LONG = 'O nome deve ter até 60 caracteres.';
export const PET_BREED_REQUIRED = 'Informe a raça do pet.';
export const PET_BREED_TOO_LONG = 'A raça deve ter até 60 caracteres.';
export const PET_SIZE_REQUIRED = 'Informe o porte do pet.';
export const PET_SEX_REQUIRED = 'Informe o sexo do pet.';
export const PET_SPECIAL_CARE_TOO_LONG = 'Use até 500 caracteres.';

export function validatePetName(value: string): ValidationResult {
  const name = value.trim();
  if (!name) return PET_NAME_REQUIRED;
  return name.length > PET_NAME_MAX ? PET_NAME_TOO_LONG : true;
}

export function validatePetBreed(value: string): ValidationResult {
  const breed = value.trim();
  if (!breed) return PET_BREED_REQUIRED;
  return breed.length > PET_BREED_MAX ? PET_BREED_TOO_LONG : true;
}

export function validatePetSize(value: string): ValidationResult {
  return value ? true : PET_SIZE_REQUIRED;
}

export function validatePetSex(value: string): ValidationResult {
  return value ? true : PET_SEX_REQUIRED;
}

export function validatePetSpecialCare(value: string): ValidationResult {
  return value.trim().length > PET_SPECIAL_CARE_MAX ? PET_SPECIAL_CARE_TOO_LONG : true;
}

import {
  PET_BREED_REQUIRED,
  PET_BREED_TOO_LONG,
  PET_NAME_REQUIRED,
  PET_NAME_TOO_LONG,
  PET_SEX_REQUIRED,
  PET_SIZE_REQUIRED,
  PET_SPECIAL_CARE_TOO_LONG,
  validatePetBreed,
  validatePetName,
  validatePetSex,
  validatePetSize,
  validatePetSpecialCare,
} from '@/modules/pets/service/pet-validation';

describe('pet-validation (mensagens do backend, pets.md)', () => {
  it('mensagens iguais as do contrato', () => {
    expect([
      PET_NAME_REQUIRED,
      PET_NAME_TOO_LONG,
      PET_BREED_REQUIRED,
      PET_BREED_TOO_LONG,
      PET_SIZE_REQUIRED,
      PET_SEX_REQUIRED,
      PET_SPECIAL_CARE_TOO_LONG,
    ]).toEqual([
      'Informe o nome do pet.',
      'O nome deve ter até 60 caracteres.',
      'Informe a raça do pet.',
      'A raça deve ter até 60 caracteres.',
      'Informe o porte do pet.',
      'Informe o sexo do pet.',
      'Use até 500 caracteres.',
    ]);
  });

  it.each([
    ['', PET_NAME_REQUIRED],
    ['   ', PET_NAME_REQUIRED],
    ['a'.repeat(61), PET_NAME_TOO_LONG],
    [`  ${'a'.repeat(60)}  `, true],
    ['Thor', true],
  ])('nome %j → %j', (value, expected) => {
    expect(validatePetName(value)).toBe(expected);
  });

  it.each([
    ['', PET_BREED_REQUIRED],
    [' \t ', PET_BREED_REQUIRED],
    ['b'.repeat(61), PET_BREED_TOO_LONG],
    [` ${'b'.repeat(60)} `, true],
  ])('raca %j → %j', (value, expected) => {
    expect(validatePetBreed(value)).toBe(expected);
  });

  it('porte e sexo obrigatorios', () => {
    expect(validatePetSize('')).toBe(PET_SIZE_REQUIRED);
    expect(validatePetSize('MID')).toBe(true);
    expect(validatePetSex('')).toBe(PET_SEX_REQUIRED);
    expect(validatePetSex('FEMALE')).toBe(true);
  });

  it.each([
    ['', true],
    ['c'.repeat(500), true],
    [`${'c'.repeat(500)}   `, true],
    ['c'.repeat(501), PET_SPECIAL_CARE_TOO_LONG],
  ])('cuidados com %#: %j', (value, expected) => {
    expect(validatePetSpecialCare(value)).toBe(expected);
  });
});

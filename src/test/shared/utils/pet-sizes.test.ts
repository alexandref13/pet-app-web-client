import { acceptedSizesLabel, ALL_PET_SIZES_LABEL, formatPetSizes, petSizeLabel } from '@/shared/utils/pet-sizes';

describe('pet-sizes', () => {
  it('petSizeLabel traduz os códigos e devolve null para o desconhecido', () => {
    expect(petSizeLabel('SMALL')).toBe('Pequeno');
    expect(petSizeLabel('MID')).toBe('Médio');
    expect(petSizeLabel('BIG')).toBe('Grande');
    expect(petSizeLabel('GIANT')).toBeNull();
    expect(petSizeLabel('toString')).toBeNull();
  });

  it('formatPetSizes: os três, em qualquer ordem, viram "Todos os portes"', () => {
    expect(formatPetSizes(['BIG', 'SMALL', 'MID'])).toBe(ALL_PET_SIZES_LABEL);
    expect(ALL_PET_SIZES_LABEL).toBe('Todos os portes');
  });

  it('formatPetSizes: lista parcial em ordem fixa', () => {
    expect(formatPetSizes(['BIG', 'SMALL'])).toBe('Pequeno, Grande');
    expect(formatPetSizes(['MID', 'SMALL'])).toBe('Pequeno, Médio');
    expect(formatPetSizes(['BIG'])).toBe('Grande');
  });

  it.each([
    [['SMALL', 'MID', 'BIG'], 'Todos os portes'],
    [['BIG', 'MID', 'SMALL'], 'Todos os portes'],
    [['MID', 'SMALL'], 'Porte: pequeno e médio'],
    [['BIG', 'SMALL'], 'Porte: pequeno e grande'],
    [['BIG'], 'Porte: grande'],
    [[], null],
  ] as const)('acceptedSizesLabel(%j) → %s', (sizes, expected) => {
    expect(acceptedSizesLabel(sizes)).toBe(expected);
  });
});

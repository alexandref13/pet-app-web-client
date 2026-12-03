import { isPetSize, sortPetSizes } from '@/data/models/pet-size';

describe('pet-size', () => {
  it('isPetSize aceita só os três códigos', () => {
    expect(isPetSize('SMALL')).toBe(true);
    expect(isPetSize('MID')).toBe(true);
    expect(isPetSize('BIG')).toBe(true);
    expect(isPetSize('small')).toBe(false);
    expect(isPetSize('GIANT')).toBe(false);
    expect(isPetSize(1)).toBe(false);
  });

  it('sortPetSizes remove repetidos e ordena de pequeno a grande', () => {
    expect(sortPetSizes(['BIG', 'SMALL', 'BIG', 'MID'])).toEqual(['SMALL', 'MID', 'BIG']);
    expect(sortPetSizes([])).toEqual([]);
  });
});

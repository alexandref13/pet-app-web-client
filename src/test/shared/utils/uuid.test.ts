import { isUuid } from '@/shared/utils/uuid';

describe('isUuid', () => {
  it.each(['5e110000-0000-4000-8000-000000000001', 'C4A10000-0000-4000-8000-00000000000A'])('aceita %s', (value) => {
    expect(isUuid(value)).toBe(true);
  });

  it.each([
    ['vazio', ''],
    ['texto', 'banho'],
    ['sem hifens', '5e110000000040008000000000000001'],
    ['curto', '5e110000-0000-4000-8000-00000000001'],
    ['com sobra', '5e110000-0000-4000-8000-000000000001/../me'],
    ['letra fora do hexa', '5e110000-0000-4000-8000-00000000000g'],
    ['numero', 1],
    ['null', null],
  ])('recusa %s', (_label, value) => {
    expect(isUuid(value)).toBe(false);
  });
});

import { formatZipCode, maskZipCode, normalizeZipCodeInput } from '@/shared/utils/zip-code';

describe('maskZipCode', () => {
  it.each([
    ['', ''],
    ['0', '0'],
    ['01310', '01310'],
    ['013101', '01310-1'],
    ['01310100', '01310-100'],
  ])('%s → %s', (digits, expected) => {
    expect(maskZipCode(digits)).toBe(expected);
  });
});

describe('normalizeZipCodeInput', () => {
  it.each([
    ['01310-100', '01310100'],
    ['01.310-100', '01310100'],
    ['013101009999', '01310100'],
    ['abc', ''],
    [' 01310 ', '01310'],
  ])('%s → %s', (text, expected) => {
    expect(normalizeZipCodeInput(text)).toBe(expected);
  });
});

describe('formatZipCode', () => {
  it('deve formatar 8 digitos e deixar outros tamanhos como vieram', () => {
    expect(formatZipCode('01310100')).toBe('01310-100');
    expect(formatZipCode('0131010')).toBe('0131010');
    expect(formatZipCode('')).toBe('');
  });
});

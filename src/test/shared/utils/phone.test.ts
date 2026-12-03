import { formatPhone, formatPhoneForSpeech, maskPhone, normalizePhoneInput } from '@/shared/utils/phone';

describe('normalizePhoneInput', () => {
  it.each([
    ['(11) 98765-4321', '11987654321'],
    ['+55 11 98765-4321', '11987654321'],
    ['55 11 98765-4321', '5511987654321'.slice(0, 11)],
    ['011987654321', '11987654321'],
    ['11 9876543210000', '11987654321'],
    ['abc', ''],
  ])('%s → %s', (text, expected) => {
    expect(normalizePhoneInput(text)).toBe(expected);
  });
});

describe('maskPhone', () => {
  it.each([
    ['', ''],
    ['1', '(1'],
    ['11', '(11'],
    ['119', '(11) 9'],
    ['119876', '(11) 9876'],
    ['1198765', '(11) 9876-5'],
    ['1134567890', '(11) 3456-7890'],
    ['11987654321', '(11) 98765-4321'],
  ])('%s → %s', (digits, expected) => {
    expect(maskPhone(digits)).toBe(expected);
  });
});

describe('formatPhone', () => {
  it('deve formatar 10 e 11 digitos e manter outros tamanhos como vieram', () => {
    expect(formatPhone('11987654321')).toBe('(11) 98765-4321');
    expect(formatPhone('1134567890')).toBe('(11) 3456-7890');
    expect(formatPhone('123')).toBe('123');
  });
});

describe('formatPhoneForSpeech', () => {
  it('deve ler digito a digito com grupos separados por virgula', () => {
    expect(formatPhoneForSpeech('11987654321')).toBe('1 1, 9 8 7 6 5, 4 3 2 1');
    expect(formatPhoneForSpeech('1134567890')).toBe('1 1, 3 4 5 6, 7 8 9 0');
    expect(formatPhoneForSpeech('')).toBe('');
  });
});

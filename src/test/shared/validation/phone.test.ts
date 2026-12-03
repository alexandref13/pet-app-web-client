import {
  PHONE_INVALID_MESSAGE,
  PHONE_PATTERN,
  PHONE_REQUIRED_MESSAGE,
  validateOptionalPhone,
  validateRequiredPhone,
} from '@/shared/validation/phone';

describe('PHONE_PATTERN', () => {
  it.each(['11987654321', '1133334444', '2124567890'])('%s casa', (digits) => {
    expect(PHONE_PATTERN.test(digits)).toBe(true);
  });

  it.each(['0187654321', '119876543', '11887654321', '1163334444', '119876543210'])('%s nao casa', (digits) => {
    expect(PHONE_PATTERN.test(digits)).toBe(false);
  });
});

describe('validateRequiredPhone', () => {
  it('deve exigir o telefone e aceitar mascara', () => {
    expect(validateRequiredPhone('')).toBe(PHONE_REQUIRED_MESSAGE);
    expect(validateRequiredPhone('(  )')).toBe(PHONE_REQUIRED_MESSAGE);
    expect(validateRequiredPhone('(11) 9876')).toBe(PHONE_INVALID_MESSAGE);
    expect(validateRequiredPhone('(11) 98765-4321')).toBe(true);
  });
});

describe('validateOptionalPhone', () => {
  it('deve aceitar em branco e validar o resto', () => {
    expect(validateOptionalPhone('')).toBe(true);
    expect(validateOptionalPhone('()-')).toBe(true);
    expect(validateOptionalPhone('(11) 9876')).toBe(PHONE_INVALID_MESSAGE);
    expect(validateOptionalPhone('(11) 3333-4444')).toBe(true);
  });
});

import {
  DECIMALS_MESSAGE,
  PRICE_INVALID_MESSAGE,
  PRICE_REQUIRED_MESSAGE,
  PRICE_ZERO_MESSAGE,
  priceOutOfRangeMessage,
  validatePrice,
} from '@/shared/validation/price';

describe('validatePrice', () => {
  it.each(['49,90', '1', '0,01', '1.234,56', 'R$ 89,90', '90071992547409,91'])('deve aceitar %s', (value) => {
    expect(validatePrice(value)).toBe(true);
  });

  it.each([
    ['', PRICE_REQUIRED_MESSAGE],
    ['   ', PRICE_REQUIRED_MESSAGE],
    ['abc', PRICE_INVALID_MESSAGE],
    ['-5', PRICE_INVALID_MESSAGE],
    ['0', PRICE_ZERO_MESSAGE],
    ['0,00', PRICE_ZERO_MESSAGE],
    ['1,999', DECIMALS_MESSAGE],
    ['99999999999999999999', priceOutOfRangeMessage()],
  ])('deve recusar %j com a mensagem esperada', (value, message) => {
    expect(validatePrice(value)).toBe(message);
  });
});

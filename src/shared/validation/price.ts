import { formatCents, MAX_CENTS, parseReaisToCents } from '@/shared/utils/money';

export const PRICE_REQUIRED_MESSAGE = 'Informe o preço.';
export const PRICE_INVALID_MESSAGE = 'Informe um preço válido, como 89,90.';
export const PRICE_ZERO_MESSAGE = 'O preço deve ser maior que zero.';
export const DECIMALS_MESSAGE = 'Use no máximo 2 casas decimais.';

export function priceOutOfRangeMessage(): string {
  return `O preço deve ser de até ${formatCents(MAX_CENTS)}.`;
}

// Preço em reais digitado (obrigatório, maior que zero)
export function validatePrice(value: string): true | string {
  const result = parseReaisToCents(value);
  switch (result.status) {
    case 'empty':
      return PRICE_REQUIRED_MESSAGE;
    case 'invalid':
      return PRICE_INVALID_MESSAGE;
    case 'too-many-decimals':
      return DECIMALS_MESSAGE;
    case 'out-of-range':
      return priceOutOfRangeMessage();
    case 'ok':
      return result.cents === 0 ? PRICE_ZERO_MESSAGE : true;
  }
}

// Dinheiro sempre em centavos inteiros (nunca float). Backend: price_cents/delivery_fee_cents (API-012).
export const MAX_CENTS = Number.MAX_SAFE_INTEGER; // 9007199254740991 — limite do backend

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

// Centavos como "123,45" ou "1.234,56" sem agrupamento: dígitos com pelo menos 3 casas ("005" → "0,05")
function splitCents(cents: number): [string, string] {
  const digits = String(cents).padStart(3, '0');
  return [digits.slice(0, -2), digits.slice(-2)];
}

// Centavos inteiros → "R$ 1.234,56". O Intl recebe um decimal em string (exato); nunca cents / 100.
export function formatCents(cents: number): string {
  if (!Number.isSafeInteger(cents) || cents < 0) {
    throw new RangeError('formatCents espera centavos inteiros e não negativos.');
  }
  const [integer, decimals] = splitCents(cents);
  // ES2023 Intl aceita um decimal em string (exato); o tipo exige StringNumericLiteral
  return brl.format(`${integer}.${decimals}` as `${number}`);
}

export type ParseCentsResult =
  | { status: 'empty' }
  | { status: 'invalid' }
  | { status: 'too-many-decimals' }
  | { status: 'out-of-range' }
  | { status: 'ok'; cents: number };

// Só dígitos ASCII; ponto apenas como separador de milhar (grupos de 3); vírgula para os centavos
const AMOUNT_PATTERN = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d+))?$/;
const CURRENCY_PREFIX = /^R\$\s*/;
const MAX_DECIMALS = 2;

// Texto em reais (pt-BR) → centavos inteiros, só com aritmética de string (sem parseFloat nem * 100)
export function parseReaisToCents(text: string): ParseCentsResult {
  const value = text.trim().replace(CURRENCY_PREFIX, '');
  if (value === '') return { status: 'empty' };
  const match = AMOUNT_PATTERN.exec(value);
  if (!match) return { status: 'invalid' };
  const [, integerPart = '', decimals = ''] = match;
  if (decimals.length > MAX_DECIMALS) return { status: 'too-many-decimals' };
  const digits = integerPart.replaceAll('.', '') + decimals.padEnd(MAX_DECIMALS, '0');
  // Number() de uma string de inteiro é exato até 2^53 − 1; acima disso deixa de ser seguro
  const cents = Number(digits);
  if (!Number.isSafeInteger(cents)) return { status: 'out-of-range' };
  return { status: 'ok', cents };
}

// Maior quantidade de dígitos de centavos que o campo aceita (MAX_CENTS tem 16)
const MAX_CENTS_DIGITS = String(MAX_CENTS).length;
const THOUSANDS = /\B(?=(\d{3})+(?!\d))/g;

// Dígitos de centavos ("8990") → texto do campo com milhar e vírgula ("89,90"); zeros à esquerda somem ("0005" → "0,05")
// Sem Number(): acima de MAX_CENTS o número perderia dígitos e o campo mostraria outro valor
function digitsToReaisInput(digits: string): string {
  const padded = digits.replace(/^0+(?=\d)/, '').padStart(3, '0');
  const integer = padded.slice(0, -2);
  const decimals = padded.slice(-2);
  return `${integer.replace(THOUSANDS, '.')},${decimals}`;
}

// Máscara do campo de valor (da direita para a esquerda, como em app de banco): cada dígito digitado entra
// nos centavos. "8990" → "89,90", "123456" → "1.234,56", "0" → "0,00"; sem dígito → "" (campo vazio).
// Tudo que não é dígito é descartado, então colar "R$ 1.234,56" também dá "1.234,56". Só aritmética de string.
export function maskReaisInput(text: string): string {
  const digits = text.replace(/\D/g, '').slice(0, MAX_CENTS_DIGITS);
  return digits === '' ? '' : digitsToReaisInput(digits);
}

// Valor inicial do campo de reais, no mesmo formato da máscara: 8990 → "89,90"; 123456 → "1.234,56"; null → ""
export function centsToReaisInput(cents: number | null): string {
  if (cents === null) return '';
  return digitsToReaisInput(String(cents));
}

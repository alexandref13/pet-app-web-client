// Telefone brasileiro (DDD + número). Máscara, normalização e leitura portadas do mobile (MOB-013).
export const PHONE_MAX_DIGITS = 11;

export function onlyDigits(text: string): string {
  return text.replace(/\D/g, '');
}

// Normaliza o que foi digitado, colado ou autopreenchido para só dígitos (DDD + número)
export function normalizePhoneInput(text: string): string {
  let digits = onlyDigits(text);
  // O 55 só é código do país quando o texto começa com "+" (55 também é um DDD real)
  if (text.trim().startsWith('+') && digits.startsWith('55')) digits = digits.slice(2);
  return digits.replace(/^0+/, '').slice(0, PHONE_MAX_DIGITS);
}

// Divide os dígitos nos grupos da máscara: DDD, miolo (4 ou 5) e final (4)
function splitPhone(digits: string): { ddd: string; middle: string; last: string } {
  const ddd = digits.slice(0, 2);
  const rest = digits.slice(2);
  const lastLength = digits.length === 11 ? 4 : Math.max(0, Math.min(4, digits.length - 6));
  const split = rest.length - lastLength;
  return { ddd, middle: rest.slice(0, split), last: rest.slice(split) };
}

// Máscara progressiva, sem separador sobrando no fim (apagar sempre remove um dígito)
export function maskPhone(digits: string): string {
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  const { ddd, middle, last } = splitPhone(digits);
  if (digits.length <= 6) return `(${ddd}) ${middle}`;
  return `(${ddd}) ${middle}-${last}`;
}

// Exibição: só formata 10 ou 11 dígitos; outro tamanho aparece como veio
export function formatPhone(digits: string): string {
  return digits.length === 10 || digits.length === 11 ? maskPhone(digits) : digits;
}

// Leitura por leitor de tela: dígito a dígito, grupos separados por vírgula
export function formatPhoneForSpeech(digits: string): string {
  if (digits.length === 0) return '';
  const spaced = (group: string) => group.split('').join(' ');
  if (digits.length <= 2) return spaced(digits);
  const { ddd, middle, last } = splitPhone(digits);
  return [ddd, middle, last]
    .filter((group) => group.length > 0)
    .map(spaced)
    .join(', ');
}

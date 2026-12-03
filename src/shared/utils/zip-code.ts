// CEP brasileiro: 8 dígitos, exibido como "00000-000"
export const ZIP_CODE_DIGITS = 8;

// Máscara progressiva, sem hífen sobrando no fim
export function maskZipCode(digits: string): string {
  return digits.length <= 5 ? digits : `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

// Normaliza o que foi digitado, colado ou autopreenchido para só dígitos (no máximo 8)
export function normalizeZipCodeInput(text: string): string {
  return text.replace(/\D/g, '').slice(0, ZIP_CODE_DIGITS);
}

// Exibição: só formata 8 dígitos; outro tamanho aparece como veio
export function formatZipCode(digits: string): string {
  return digits.length === ZIP_CODE_DIGITS ? maskZipCode(digits) : digits;
}

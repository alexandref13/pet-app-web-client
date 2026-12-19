// Regras puras das caixas do código (um dígito por caixa). O valor entregue ao formulário é uma string em que cada
// posição é a caixa de mesmo índice; caixa vazia no meio vira espaço ("12 456") e o fim vazio é cortado ("123").
// Assim a validação existente (normalizeCode tira os espaços + 6 dígitos) recusa código com buraco.

const DIGIT = /^[0-9]$/;
const HOLE = ' ';

export function onlyDigits(text: string): string {
  return text.replace(/\D/g, '');
}

export function toSlots(value: string, length: number): string[] {
  return Array.from({ length }, (_, index) => {
    const char = value.charAt(index);
    return DIGIT.test(char) ? char : '';
  });
}

export function fromSlots(slots: readonly string[]): string {
  return slots
    .map((slot) => slot || HOLE)
    .join('')
    .trimEnd();
}

export function isComplete(slots: readonly string[]): boolean {
  return slots.every(Boolean);
}

export function firstEmptyIndex(slots: readonly string[]): number {
  return slots.findIndex((slot) => !slot);
}

// Escreve os dígitos a partir de `start`. Um código inteiro (colado ou autopreenchido em qualquer caixa) preenche
// desde a primeira. Devolve a última caixa escrita (para o foco seguir dali).
export function fillSlots(
  slots: readonly string[],
  start: number,
  digits: string,
): { slots: string[]; lastIndex: number } {
  const from = digits.length >= slots.length ? 0 : start;
  const chars = digits.slice(0, slots.length - from).split('');
  const next = [...slots];
  chars.forEach((digit, offset) => {
    next[from + offset] = digit;
  });
  return { slots: next, lastIndex: from + chars.length - 1 };
}

// Digitar numa caixa que já tem dígito, com o cursor fora da seleção, junta o antigo e o novo ("37" ou "73"):
// fica só o novo. Mais de dois dígitos é colagem/autopreenchimento e passa inteiro.
export function typedDigits(raw: string, current: string): string {
  const digits = onlyDigits(raw);
  if (!current || digits.length !== 2) return digits;
  return digits.startsWith(current) ? digits.slice(1) : digits.slice(0, 1);
}

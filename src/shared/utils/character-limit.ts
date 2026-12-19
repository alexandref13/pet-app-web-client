// Aviso de limite de caracteres (porta de mobile/src/shared/utils/character-limit.ts). Limiares em caracteres que
// RESTAM; o último (0) é o limite atingido
export const CHARACTER_LIMIT_THRESHOLDS = [50, 10, 0] as const;

// Quantos limiares já foram cruzados: 0 = longe, 1 = restam ≤ 50, 2 = restam ≤ 10, 3 = no limite
export function characterLimitLevel(length: number, max: number): number {
  const left = max - length;
  return CHARACTER_LIMIT_THRESHOLDS.filter((threshold) => left <= threshold).length;
}

export function characterLimitMessage(length: number, max: number): string {
  const left = Math.max(0, max - length);
  if (left === 0) return `Limite de ${max} caracteres atingido.`;
  if (left === 1) return 'Resta 1 caractere.';
  return `Restam ${left} caracteres.`;
}

// Contador visível: "120/500"
export function characterCountLabel(length: number, max: number): string {
  return `${length}/${max}`;
}

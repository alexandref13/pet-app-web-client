const DIGITS_ONLY = /^\d+$/;

// Página 1-based da URL; qualquer valor fora do formato (vazio, negativo, decimal, notação científica, além do seguro) vira 1
export function parsePageParam(value: string | null): number {
  if (value === null || !DIGITS_ONLY.test(value)) return 1;
  const page = Number(value);
  return Number.isSafeInteger(page) && page >= 1 ? page : 1;
}

// Compara query strings ignorando a ordem dos parâmetros
export function isSameSearch(a: string, b: string): boolean {
  const normalize = (search: string) => {
    const params = new URLSearchParams(search);
    params.sort();
    return params.toString();
  };
  return normalize(a) === normalize(b);
}

function storesCount(total: number): string {
  return total === 1 ? '1 loja' : `${total} lojas`;
}

// Texto anunciado (role="status") quando o resultado aplicado muda: "N lojas" ou "N lojas para “termo”"
export function resultsSummary(total: number, term: string): string {
  const count = storesCount(total);
  return term === '' ? count : `${count} para “${term}”`;
}

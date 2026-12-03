function asRecord(state: unknown): Record<string, unknown> {
  return typeof state === 'object' && state !== null ? (state as Record<string, unknown>) : {};
}

// Aviso de salvamento levado pela navegação (location.state.notice)
export function readNotice(state: unknown): string | null {
  const { notice } = asRecord(state);
  return typeof notice === 'string' && notice !== '' ? notice : null;
}

// Query string da lista de origem (location.state.listSearch): "" ou iniciada por "?";
// qualquer outra coisa (inclusive caminhos vindos do histórico) → null
export function readListSearch(state: unknown): string | null {
  const { listSearch } = asRecord(state);
  if (typeof listSearch === 'string' && (listSearch === '' || listSearch.startsWith('?'))) return listSearch;
  return null;
}

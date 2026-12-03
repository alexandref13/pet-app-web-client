function asRecord(state: unknown): Record<string, unknown> {
  return typeof state === 'object' && state !== null ? (state as Record<string, unknown>) : {};
}

const MAX_HIGHLIGHT_IDS = 50;
const HIGHLIGHT_ID_PATTERN = /^[0-9A-Za-z-]{1,64}$/;

// Ids dos agendamentos novos que a página deve destacar (location.state.highlightAppointmentIds)
export function toHighlightState(ids: readonly string[]): { highlightAppointmentIds: string[] } {
  return { highlightAppointmentIds: [...ids] };
}

// Lista de até 50 ids no formato esperado; qualquer outra coisa (histórico adulterado) → []
export function readHighlightIds(state: unknown): string[] {
  const { highlightAppointmentIds } = asRecord(state);
  if (!Array.isArray(highlightAppointmentIds) || highlightAppointmentIds.length > MAX_HIGHLIGHT_IDS) return [];
  const isValid = highlightAppointmentIds.every((id) => typeof id === 'string' && HIGHLIGHT_ID_PATTERN.test(id));
  return isValid ? (highlightAppointmentIds as string[]) : [];
}

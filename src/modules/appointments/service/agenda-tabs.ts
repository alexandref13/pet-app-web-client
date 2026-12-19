import type { Appointment, AppointmentScope } from '@/data/models/appointment';
import { AGENDA_PAST_TAB_VALUE, AGENDA_TAB_PARAM, agendaSearch } from '@/navigation/paths';
import { isSameSearch } from '@/shared/utils/search-params';

import { isCancellable } from './appointment-rules';

export type ParsedAgendaTab = {
  scope: AppointmentScope;
  // Busca canônica da aba ("" em Próximos, "?aba=anteriores" em Anteriores); parâmetros desconhecidos ficam de fora
  canonicalSearch: string;
};

// Aba na URL (A1): ausente = Próximos; "anteriores" = Anteriores; qualquer outro valor vira Próximos (a página troca
// a entrada com replace)
export function parseAgendaTab(params: URLSearchParams): ParsedAgendaTab {
  const scope: AppointmentScope = params.get(AGENDA_TAB_PARAM) === AGENDA_PAST_TAB_VALUE ? 'past' : 'upcoming';
  return { scope, canonicalSearch: agendaSearch(scope) };
}

export { isSameSearch };

// Em que aba o agendamento aparece (destino do "Agenda" da trilha): a API põe em Próximos só SCHEDULED que ainda não
// começou; o resto (cancelado, concluído, desconhecido, agendado que já passou) fica em Anteriores
export function appointmentTab(appointment: Pick<Appointment, 'status' | 'startsAt'>, nowMs: number): AppointmentScope {
  return isCancellable(appointment, nowMs) ? 'upcoming' : 'past';
}

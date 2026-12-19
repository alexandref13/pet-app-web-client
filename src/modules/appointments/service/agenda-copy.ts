// Textos da Agenda e do detalhe do agendamento (WC-007; porta de use-my-appointments/use-appointment-detail do
// mobile). Afirmados em teste
export const AGENDA_TITLE = 'Agenda';
export const NEW_APPOINTMENT_LABEL = 'Agendar serviço';
export const AGENDA_TABS_LABEL = 'Agendamentos';
export const UPCOMING_TAB_LABEL = 'Próximos';
export const PAST_TAB_LABEL = 'Anteriores';

export const LOADING_APPOINTMENTS_LABEL = 'Carregando agendamentos';
export const MORE_APPOINTMENTS_LOADED = 'Mais agendamentos carregados';
export const LOAD_MORE_APPOINTMENTS_LABEL = 'Mostrar mais agendamentos';
export const RETRY_LABEL = 'Tentar novamente';
export const EXPLORE_STORES_LABEL = 'Explorar lojas';
export const EMPTY_UPCOMING_TITLE = 'Você ainda não tem agendamentos';
export const EMPTY_UPCOMING_DESCRIPTION = 'Agende banho, tosa e outros serviços para seu pet.';
export const EMPTY_PAST_TITLE = 'Nenhum agendamento anterior';

// "1 agendamento" / "3 agendamentos" (total da API, não só o que já foi carregado)
export function appointmentsCountLabel(total: number): string {
  return total === 1 ? '1 agendamento' : `${total} agendamentos`;
}

// Detalhe
export const APPOINTMENT_TITLE_FALLBACK = 'Agendamento';
export const LOADING_APPOINTMENT_LABEL = 'Carregando agendamento';
export const NOT_FOUND_MESSAGE = 'Agendamento não encontrado.';
export const VIEW_AGENDA_LABEL = 'Ver agenda';
export const BREADCRUMB_LABEL = 'Trilha';
export const BREADCRUMB_AGENDA_LABEL = 'Agenda';
export const SERVICE_ROW_LABEL = 'Serviço';
export const STORE_ROW_LABEL = 'Loja';
export const PET_ROW_LABEL = 'Pet';
export const PROFESSIONAL_ROW_LABEL = 'Profissional';
export const DURATION_ROW_LABEL = 'Duração';
export const PRICE_ROW_LABEL = 'Valor';
export const CUSTOMER_NOTE_ROW_LABEL = 'Sua observação';

// Cancelar (MOB-034: folha de confirmação)
export const CANCEL_LABEL = 'Cancelar agendamento';
export const CANCEL_TITLE = 'Cancelar agendamento?';
export const CANCEL_MESSAGE = 'O horário fica livre para outros clientes.';
export const CANCEL_KEEP = 'Voltar';
export const CANCEL_CONFIRM = 'Cancelar agendamento';
export const CANCELLED_ANNOUNCEMENT = 'Agendamento cancelado.';

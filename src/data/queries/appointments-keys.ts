import type { AppointmentScope } from '@/data/models/appointment';

// Agendamentos do cliente (src/data: lidos pelo agendamento, pela Agenda e pelo Início). Tudo debaixo de lists() é
// invalidado junto depois de agendar ou cancelar
export const appointmentsKeys = {
  all: ['appointments'] as const,
  lists: () => [...appointmentsKeys.all, 'list'] as const,
  list: (scope: AppointmentScope) => [...appointmentsKeys.lists(), { scope }] as const,
  // 'pet' (texto) fica fora das listas por escopo (que usam um objeto)
  petUpcomingAll: () => [...appointmentsKeys.lists(), 'pet'] as const,
  petUpcoming: (petId: string) => [...appointmentsKeys.petUpcomingAll(), petId] as const,
  detail: (id: string) => [...appointmentsKeys.all, 'detail', id] as const,
};

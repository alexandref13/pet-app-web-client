// Agendamentos do cliente. WC-005 usa a agenda do pet; WC-017 soma list(scope) e detail(id) debaixo de all
export const appointmentsKeys = {
  all: ['appointments'] as const,
  lists: () => [...appointmentsKeys.all, 'list'] as const,
  // 'pet' (texto) fica fora das listas por escopo (que usam um objeto)
  petUpcomingAll: () => [...appointmentsKeys.lists(), 'pet'] as const,
  petUpcoming: (petId: string) => [...appointmentsKeys.petUpcomingAll(), petId] as const,
};

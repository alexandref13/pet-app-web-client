import { useInfiniteQuery } from '@tanstack/react-query';

import type { AppointmentScope } from '@/data/models/appointment';
import { appointmentsKeys } from '@/data/queries/appointments-keys';
import { FRESHNESS } from '@/data/queries/query-freshness';
import { appointmentsRepository } from '@/data/repository/appointments-repository';

// Tamanho da página da Agenda (o Início, WC-012, usa o mesmo: uma entrada de cache só por escopo)
export const APPOINTMENTS_PAGE_SIZE = 20;

// Dona das listas da Agenda (porta do mobile): um cache por escopo (próximos / anteriores), páginas de 20. Muda por
// ação de terceiros (a loja cancela, o tempo move Próximos para Anteriores): FRESHNESS.live
export function useAppointmentsInfiniteQuery(scope: AppointmentScope) {
  return useInfiniteQuery({
    queryKey: appointmentsKeys.list(scope),
    queryFn: ({ pageParam }) => appointmentsRepository.list({ scope, page: pageParam, size: APPOINTMENTS_PAGE_SIZE }),
    initialPageParam: 0,
    getNextPageParam: (last) => (last.page + 1 < last.totalPages ? last.page + 1 : undefined),
    staleTime: FRESHNESS.live,
  });
}

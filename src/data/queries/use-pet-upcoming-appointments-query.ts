import { useQuery } from '@tanstack/react-query';

import { appointmentsKeys } from '@/data/queries/appointments-keys';
import { FRESHNESS } from '@/data/queries/query-freshness';
import { appointmentsRepository } from '@/data/repository/appointments-repository';

// Agenda do pet para esconder horários em que ele já está ocupado (em qualquer loja). Sem retry: é só um filtro,
// então a falha vira "sem filtro" na hora em vez de segurar os horários em carregamento
export function usePetUpcomingAppointmentsQuery(petId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: appointmentsKeys.petUpcoming(petId ?? ''),
    queryFn: () => appointmentsRepository.listPetUpcoming(petId ?? ''),
    staleTime: FRESHNESS.live,
    retry: false,
    enabled: enabled && petId !== null,
  });
}

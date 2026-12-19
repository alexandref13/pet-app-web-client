import { useQuery } from '@tanstack/react-query';

import { appointmentsKeys } from '@/data/queries/appointments-keys';
import { FRESHNESS } from '@/data/queries/query-freshness';
import { appointmentsRepository } from '@/data/repository/appointments-repository';
import { isUuid } from '@/shared/utils/uuid';

// Um agendamento do cliente (GET /me/appointments/{id}). Id que não é UUID não vai à rede (o servidor responderia
// 400): a query fica desligada e a página mostra "não encontrado". Depois de agendar, a mutation já gravou o detalhe
export function useAppointmentQuery(appointmentId: string) {
  return useQuery({
    queryKey: appointmentsKeys.detail(appointmentId),
    queryFn: () => appointmentsRepository.get(appointmentId),
    staleTime: FRESHNESS.live,
    enabled: isUuid(appointmentId),
  });
}

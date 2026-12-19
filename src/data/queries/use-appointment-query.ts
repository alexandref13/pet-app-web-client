import { useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query';

import type { Appointment } from '@/data/models/appointment';
import { appointmentsKeys } from '@/data/queries/appointments-keys';
import { findInFreshAppointmentLists } from '@/data/queries/appointments-list-cache';
import { isSeedOnly } from '@/data/queries/list-seed';
import { FRESHNESS } from '@/data/queries/query-freshness';
import { appointmentsRepository } from '@/data/repository/appointments-repository';
import { APPOINTMENT_NOT_FOUND, hasApiErrorCode } from '@/shared/helpers/has-api-error-code';
import { isUuid } from '@/shared/utils/uuid';

// Só o que os consumidores leem (detalhe da Agenda, página de confirmado): nunca o spread do useQuery
export type AppointmentQueryResult = Pick<UseQueryResult<Appointment, Error>, 'data' | 'error' | 'isPending' | 'isError' | 'refetch'>;

// Um agendamento do cliente (GET /me/appointments/{id}). Id que não é UUID não vai à rede (o servidor responderia
// 400): a query fica desligada e a página mostra "não encontrado". Depois de agendar ou cancelar, a mutation já gravou
// o detalhe. Sem ele, uma lista fresca da Agenda semeia (WC-007): 0 requisições
export function useAppointmentQuery(appointmentId: string): AppointmentQueryResult {
  const queryClient = useQueryClient();
  // Uma leitura só: o dado e o dataUpdatedAt vêm da mesma lista (só vale na criação da query)
  const seed = findInFreshAppointmentLists(queryClient, appointmentId);
  const query = useQuery({
    queryKey: appointmentsKeys.detail(appointmentId),
    queryFn: () => appointmentsRepository.get(appointmentId),
    staleTime: FRESHNESS.live,
    enabled: isUuid(appointmentId),
    initialData: seed?.appointment,
    initialDataUpdatedAt: seed?.dataUpdatedAt,
  });
  // Lê as props antes de decidir, sem curto-circuito: o React Query só notifica o que foi lido
  const { data, error, isPending, isError, refetch } = query;
  // Detalhe só semeado cujo GET respondeu 404: o agendamento sumiu. O gravado por create/cancel nunca entra aqui;
  // qualquer outro erro mantém o seed
  if (isError && data && hasApiErrorCode(error, APPOINTMENT_NOT_FOUND) && isSeedOnly(queryClient, appointmentsKeys.detail(appointmentId))) {
    return { data: undefined, error, isPending, isError, refetch };
  }
  return { data, error, isPending, isError, refetch };
}

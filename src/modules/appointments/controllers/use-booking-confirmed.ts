import { useMemo } from 'react';

import { useAppointmentQuery } from '@/data/queries/use-appointment-query';
import { getErrorMessage } from '@/shared/helpers/get-error-message';
import { APPOINTMENT_NOT_FOUND, hasApiErrorCode, hasApiErrorStatus } from '@/shared/helpers/has-api-error-code';
import { isUuid } from '@/shared/utils/uuid';

import { toConfirmedAppointmentView } from '../service/appointment-formatters';

export type BookingConfirmedStatus = 'loading' | 'ready' | 'notFound' | 'error';

// Página de confirmado (WC-017): logo depois de agendar, o detalhe já está no cache (0 requisições); na recarga,
// GET /me/appointments/{id}. Id fora do formato não vai à rede
export function useBookingConfirmed(appointmentId: string) {
  const query = useAppointmentQuery(appointmentId);
  const { data } = query;
  const view = useMemo(() => (data ? toConfirmedAppointmentView(data) : null), [data]);

  let status: BookingConfirmedStatus = 'loading';
  if (!isUuid(appointmentId)) status = 'notFound';
  else if (data) status = 'ready';
  else if (query.isError) {
    const isNotFound = hasApiErrorCode(query.error, APPOINTMENT_NOT_FOUND) || hasApiErrorStatus(query.error, 400);
    status = isNotFound ? 'notFound' : 'error';
  }

  return {
    status,
    view,
    errorMessage: getErrorMessage(query.error),
    retry: () => void query.refetch(),
  };
}

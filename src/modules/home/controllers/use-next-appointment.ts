import { useMemo } from 'react';

import { useAppointmentsInfiniteQuery } from '@/data/queries/use-appointments-infinite-query';
import { getErrorMessage } from '@/shared/helpers/get-error-message';

import { toNextAppointmentView } from '../service/next-appointment-view';

// "Próximo agendamento" (WC-012): o 1º item da página 0 da lista de Próximos da Agenda (mesmo hook e parâmetros, então
// a mesma entrada de cache: nenhuma requisição a mais, e o detalhe abre semeado pela lista). A API devolve só os
// agendados que ainda não começaram, do mais próximo ao mais distante.
export function useNextAppointment() {
  const query = useAppointmentsInfiniteQuery('upcoming');
  const { data, error, isPending, isError } = query;
  const first = data?.pages[0]?.items[0];
  const view = useMemo(() => (first ? toNextAppointmentView(first) : null), [first]);

  return {
    view,
    isLoading: isPending,
    // Recarga em segundo plano que falha mantém o cartão
    isError: isError && data === undefined,
    errorMessage: getErrorMessage(error),
    isEmpty: data !== undefined && view === null,
    retry: () => void query.refetch(),
  };
}

export type NextAppointmentController = ReturnType<typeof useNextAppointment>;

import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';

import { appointmentsKeys } from '@/data/queries/appointments-keys';
import { useAppointmentQuery } from '@/data/queries/use-appointment-query';
import { getErrorMessage, getErrorMessageWithRetry } from '@/shared/helpers/get-error-message';
import {
  APPOINTMENT_NOT_CANCELLABLE,
  APPOINTMENT_NOT_FOUND,
  hasApiErrorCode,
} from '@/shared/helpers/has-api-error-code';
import { isUuid } from '@/shared/utils/uuid';

import { useCancelAppointmentMutation } from '../data/queries/use-cancel-appointment-mutation';
import { appointmentTab } from '../service/agenda-tabs';
import { CANCELLED_ANNOUNCEMENT } from '../service/agenda-copy';
import { isCancellable } from '../service/appointment-rules';
import { toAppointmentDetailView } from '../service/appointment-formatters';

// Resultado do confirmar: a página escolhe o foco (h1 no sucesso; o botão Cancelar quando ele continua lá).
// 'ignored' = segundo toque com o primeiro em andamento
export type CancelOutcome = 'cancelled' | 'notCancellable' | 'notFound' | 'failed' | 'ignored';

type UseAppointmentDetailParams = {
  appointmentId: string;
  // Injetável para teste
  now?: () => number;
};

const systemNow = (): number => Date.now();

// Detalhe do agendamento + cancelar (porta de use-appointment-detail do mobile). Semeado por uma lista fresca da
// Agenda (0 requisições); sem ela, GET /me/appointments/{id}
export function useAppointmentDetail({ appointmentId, now = systemNow }: UseAppointmentDetailParams) {
  const queryClient = useQueryClient();
  const { data, error, isPending, isError, refetch } = useAppointmentQuery(appointmentId);
  const cancelMutation = useCancelAppointmentMutation();
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelNotFound, setCancelNotFound] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  // Trava de envio (dois toques no mesmo tick = um POST); solta em todo desfecho
  const isCancellingRef = useRef(false);

  const view = useMemo(() => (data ? toAppointmentDetailView(data) : null), [data]);
  const isInvalidId = !isUuid(appointmentId);
  const isNotFound = isInvalidId || (hasApiErrorCode(error, APPOINTMENT_NOT_FOUND) && !data) || cancelNotFound;
  // Só o 404 do servidor invalida (o id fora do formato nem foi à rede)
  const isGoneOnServer = !isInvalidId && isNotFound;

  // Nenhuma lista da Agenda pode seguir mostrando o que sumiu: invalida uma vez quando o 404 aparece
  useEffect(() => {
    if (isGoneOnServer) void queryClient.invalidateQueries({ queryKey: appointmentsKeys.lists() });
  }, [isGoneOnServer, queryClient]);

  const nowMs = now();
  const canCancel = !!data && isCancellable(data, nowMs);

  const confirmCancel = async (): Promise<CancelOutcome> => {
    if (isCancellingRef.current) return 'ignored';
    isCancellingRef.current = true;
    setCancelError(null);
    setAnnouncement('');
    try {
      await cancelMutation.mutateAsync(appointmentId);
      setAnnouncement(CANCELLED_ANNOUNCEMENT);
      return 'cancelled';
    } catch (failure) {
      if (hasApiErrorCode(failure, APPOINTMENT_NOT_CANCELLABLE)) {
        setCancelError(getErrorMessage(failure));
        // O estado real (refeito) decide se o botão fica
        void queryClient.invalidateQueries({ queryKey: appointmentsKeys.detail(appointmentId), exact: true });
        void queryClient.invalidateQueries({ queryKey: appointmentsKeys.lists() });
        return 'notCancellable';
      }
      if (hasApiErrorCode(failure, APPOINTMENT_NOT_FOUND)) {
        setCancelNotFound(true);
        return 'notFound';
      }
      setCancelError(getErrorMessageWithRetry(failure));
      return 'failed';
    } finally {
      isCancellingRef.current = false;
    }
  };

  return {
    view,
    // Aba onde este agendamento aparece (o "Agenda" da trilha leva para ela)
    tab: data ? appointmentTab(data, nowMs) : null,
    isLoading: !isNotFound && !data && isPending && !isError,
    isNotFound,
    isError: !isNotFound && !data && isError,
    errorMessage: getErrorMessage(error),
    canCancel,
    isCancelling: cancelMutation.isPending,
    cancelError,
    announcement,
    isDialogOpen,
    openCancel: () => {
      setCancelError(null);
      setIsDialogOpen(true);
    },
    // Voltar/Esc: ignorado enquanto o pedido está em andamento
    closeCancel: () => {
      if (!isCancellingRef.current) setIsDialogOpen(false);
    },
    // Fecha depois do desfecho (a página já escolheu o foco)
    finishCancel: () => setIsDialogOpen(false),
    confirmCancel,
    retry: () => void refetch(),
  };
}

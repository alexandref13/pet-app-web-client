import { useMutation, useQueryClient } from '@tanstack/react-query';

import { appointmentsKeys } from '@/data/queries/appointments-keys';
import { removeFromFreshUpcomingList } from '@/data/queries/appointments-list-cache';
import { appointmentsRepository } from '@/data/repository/appointments-repository';

import { availabilityKeys } from './availability-keys';

// POST /me/appointments/{id}/cancel (WC-007, porta de use-cancel-appointment-mutation do mobile). Fica no módulo:
// invalida availabilityKeys, que só o agendamento conhece
export function useCancelAppointmentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => appointmentsRepository.cancel(id),
    onSuccess: async (appointment) => {
      // Um GET do detalhe em voo (de antes do cancelamento) chegaria depois e traria "Agendado" de volta
      await queryClient.cancelQueries({ queryKey: appointmentsKeys.detail(appointment.id), exact: true });
      queryClient.setQueryData(appointmentsKeys.detail(appointment.id), appointment);
      // Conferir e escrever no mesmo bloco síncrono: a lista não muda de estado no meio. Cancelar tira a linha de
      // Próximos (dá para reescrever) e a põe em Anteriores (só a API sabe ordenar): invalida
      if (removeFromFreshUpcomingList(queryClient, appointment.id)) {
        void queryClient.invalidateQueries({ queryKey: appointmentsKeys.list('past') });
        void queryClient.invalidateQueries({ queryKey: appointmentsKeys.petUpcomingAll() });
      } else {
        void queryClient.invalidateQueries({ queryKey: appointmentsKeys.lists() });
      }
      // O horário volta a ficar livre
      void queryClient.invalidateQueries({
        queryKey: availabilityKeys.service(appointment.store.id, appointment.service.id),
      });
    },
  });
}

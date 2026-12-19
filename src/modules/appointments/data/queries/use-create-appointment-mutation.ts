import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { Appointment, CreateAppointmentInput } from '@/data/models/appointment';
import { appointmentsKeys } from '@/data/queries/appointments-keys';
import { appointmentsRepository } from '@/data/repository/appointments-repository';

import { availabilityKeys } from './availability-keys';

// POST /me/appointments (WC-017). A observação pode ter dado pessoal: gcTime 0 (e o controller chama reset() no
// finally), então as variáveis não ficam no cache de mutations
type CreateAppointmentOptions = {
  // Chamado antes de gravar e invalidar o cache (o fluxo trava o guarda antes de qualquer refetch)
  onCreated?: (appointment: Appointment) => void;
};

export function useCreateAppointmentMutation({ onCreated }: CreateAppointmentOptions = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateAppointmentInput) => appointmentsRepository.create(input),
    gcTime: 0,
    onSuccess: (appointment) => {
      onCreated?.(appointment);
      // A página de confirmado lê do cache, sem nova requisição
      queryClient.setQueryData(appointmentsKeys.detail(appointment.id), appointment);
      // lists() é prefixo de petUpcomingAll(): a agenda do pet (filtro do passo 2) vai junto
      void queryClient.invalidateQueries({ queryKey: appointmentsKeys.lists() });
      void queryClient.invalidateQueries({
        queryKey: availabilityKeys.service(appointment.store.id, appointment.service.id),
      });
    },
  });
}

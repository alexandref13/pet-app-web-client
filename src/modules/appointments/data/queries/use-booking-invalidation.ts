import { useQueryClient } from '@tanstack/react-query';

import { appointmentsKeys } from '@/data/queries/appointments-keys';
import { petsKeys } from '@/data/queries/pets-keys';

import { availabilityKeys } from './availability-keys';
import { bookingKeys } from './booking-keys';

// Invalidações dos erros do confirmar (WC-017), cada uma com a key mais estreita que resolve o caso
export function useBookingInvalidation(storeId: string, serviceId: string) {
  const queryClient = useQueryClient();
  return {
    // Horários do serviço (todas as escolhas de profissional e janelas)
    availability: () => void queryClient.invalidateQueries({ queryKey: availabilityKeys.service(storeId, serviceId) }),
    // Listas da agenda e a agenda do pet (petUpcomingAll fica debaixo de lists())
    appointmentLists: () => void queryClient.invalidateQueries({ queryKey: appointmentsKeys.lists() }),
    // Serviço sendo agendado (portes aceitos)
    service: () => void queryClient.invalidateQueries({ queryKey: bookingKeys.service(storeId, serviceId) }),
    pets: () => void queryClient.invalidateQueries({ queryKey: petsKeys.list() }),
  };
}

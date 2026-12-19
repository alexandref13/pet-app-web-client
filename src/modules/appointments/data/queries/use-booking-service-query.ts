import { useQuery } from '@tanstack/react-query';

import { FRESHNESS } from '@/data/queries/query-freshness';

import { bookingRepository } from '../repository/booking-repository';

import { bookingKeys } from './booking-keys';

// Serviço sendo agendado (catálogo da loja). Desligado com ids fora do formato (a página mostra "indisponível")
export function useBookingServiceQuery(storeId: string, serviceId: string, enabled: boolean) {
  return useQuery({
    queryKey: bookingKeys.service(storeId, serviceId),
    queryFn: () => bookingRepository.findService(storeId, serviceId),
    staleTime: FRESHNESS.catalog,
    enabled,
  });
}

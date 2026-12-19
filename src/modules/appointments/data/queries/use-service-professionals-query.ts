import { useQuery } from '@tanstack/react-query';

import { FRESHNESS } from '@/data/queries/query-freshness';

import { bookingRepository } from '../repository/booking-repository';

import { bookingKeys } from './booking-keys';

// Profissionais do serviço e o modo da loja. live e sem retry: a falha degrada na hora para o fluxo de sempre
// (sem escolha) em vez de segurar o passo; o 404 PROFESSIONAL_NOT_FOUND cobre a diferença
export function useServiceProfessionalsQuery(storeId: string, serviceId: string, enabled: boolean) {
  return useQuery({
    queryKey: bookingKeys.professionals(storeId, serviceId),
    queryFn: () => bookingRepository.listProfessionals(storeId, serviceId),
    staleTime: FRESHNESS.live,
    retry: false,
    enabled,
  });
}

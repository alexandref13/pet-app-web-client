import { useInfiniteQuery } from '@tanstack/react-query';

import { FRESHNESS } from '@/data/queries/query-freshness';

import { availabilityRange, nextAvailabilityFrom } from '../../service/booking-window';
import { bookingRepository } from '../repository/booking-repository';

import { availabilityKeys } from './availability-keys';

type AvailabilityQueryParams = {
  storeId: string;
  serviceId: string;
  professionalId: string | null;
  from: string;
  enabled: boolean;
};

// Páginas de 15 dias a partir de `from` (hoje em São Paulo), até 60 dias. live e sem retry: horários frescos e erro
// na hora (a página oferece "Tentar novamente")
export function useAvailabilityInfiniteQuery({ storeId, serviceId, professionalId, from, enabled }: AvailabilityQueryParams) {
  return useInfiniteQuery({
    queryKey: availabilityKeys.range(storeId, serviceId, professionalId, from),
    queryFn: async ({ pageParam }) => {
      const range = availabilityRange(pageParam, from);
      const availability = await bookingRepository.getAvailability({ storeId, serviceId, professionalId, ...range });
      return { pageFrom: pageParam, days: availability.days };
    },
    initialPageParam: from,
    getNextPageParam: (last) => nextAvailabilityFrom(last.pageFrom, from),
    staleTime: FRESHNESS.live,
    retry: false,
    enabled,
  });
}

import { useQuery, useQueryClient } from '@tanstack/react-query';

import { FRESHNESS } from '@/data/queries/query-freshness';
import { findInFreshStoreServices, type CachedStoreService } from '@/data/queries/store-catalog-cache';

import type { BookingService } from '../models/booking-service';
import { bookingRepository } from '../repository/booking-repository';

import { bookingKeys } from './booking-keys';

// Serviço sendo agendado (catálogo da loja). Desligado com ids fora do formato (a página mostra "indisponível").
// Vindo do perfil da loja, nasce do cache dele (serviços + nome da loja) com a idade dele: 0 requisição a mais dentro
// da janela do catálogo; sem cache fresco, procura nas páginas da loja como antes
export function useBookingServiceQuery(storeId: string, serviceId: string, enabled: boolean) {
  const queryClient = useQueryClient();
  // Uma leitura só para os dois callbacks: lidas em separado, a janela de 5 min poderia vencer entre elas e o seed
  // nasceria com Date.now() (fresco por mais 5 min)
  let lookup: { value: CachedStoreService | undefined } | undefined;
  const readCached = () => (lookup ??= { value: enabled ? findInFreshStoreServices(queryClient, storeId, serviceId) : undefined }).value;
  return useQuery({
    queryKey: bookingKeys.service(storeId, serviceId),
    queryFn: () => bookingRepository.findService(storeId, serviceId),
    staleTime: FRESHNESS.catalog,
    enabled,
    initialData: (): BookingService | undefined => {
      const cached = readCached();
      if (!cached) return undefined;
      const { service, storeName } = cached;
      return {
        id: service.id,
        storeId,
        storeName,
        type: service.type,
        name: service.name,
        priceCents: service.priceCents,
        durationMinutes: service.durationMinutes,
        acceptedSizes: service.acceptedSizes,
      };
    },
    initialDataUpdatedAt: () => readCached()?.dataUpdatedAt,
  });
}

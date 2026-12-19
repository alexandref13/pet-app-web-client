import { renderHook, waitFor } from '@testing-library/react';

import { createQueryClient } from '@/app/query-client';
import { storesKeys } from '@/data/queries/stores-keys';
import { toStoreProfile, toStoreService } from '@/data/repository/stores-repository';
import { useBookingServiceQuery } from '@/modules/appointments/data/queries/use-booking-service-query';
import { bookingKeys } from '@/modules/appointments/data/queries/booking-keys';
import { bookingRepository, toBookingService } from '@/modules/appointments/data/repository/booking-repository';
import { makeWrapper } from '@/test/support/query-client';
import { SERVICE_ID, serviceDto, STORE_ID, storeProfileDto } from '@/test/support/stores';

const NOW = Date.parse('2026-12-01T12:00:00Z');

describe('useBookingServiceQuery', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  function seededClient() {
    const client = createQueryClient();
    client.setQueryData(storesKeys.detail(STORE_ID), toStoreProfile(storeProfileDto), { updatedAt: NOW - 1_000 });
    client.setQueryData(
      storesKeys.services(STORE_ID),
      {
        pages: [{ items: [toStoreService(serviceDto)], page: 0, size: 20, totalItems: 1, totalPages: 1 }],
        pageParams: [0],
      },
      { updatedAt: NOW - 1_000 },
    );
    return client;
  }

  it('vindo do perfil: nasce do cache (serviço + nome da loja), sem buscar', () => {
    const findService = vi.spyOn(bookingRepository, 'findService');
    const client = seededClient();

    const { result } = renderHook(() => useBookingServiceQuery(STORE_ID, SERVICE_ID, true), {
      wrapper: makeWrapper(client),
    });

    const service = toStoreService(serviceDto);
    expect(result.current.data).toEqual({
      id: SERVICE_ID,
      storeId: STORE_ID,
      storeName: storeProfileDto.name,
      type: service.type,
      name: service.name,
      priceCents: service.priceCents,
      durationMinutes: service.durationMinutes,
      acceptedSizes: service.acceptedSizes,
    });
    expect(result.current.dataUpdatedAt).toBe(NOW - 1_000);
    expect(findService).not.toHaveBeenCalled();
  });

  it('o seed é o mesmo serviço que a busca própria do agendamento devolveria para o mesmo objeto', () => {
    const client = seededClient();

    const { result } = renderHook(() => useBookingServiceQuery(STORE_ID, SERVICE_ID, true), {
      wrapper: makeWrapper(client),
    });

    // GET /stores/{id}/services devolve o mesmo objeto nas duas leituras; o agendamento lê o nome da loja de service.store
    const fromBookingLookup = toBookingService({
      ...serviceDto,
      store: { id: STORE_ID, name: storeProfileDto.name },
    } as Parameters<typeof toBookingService>[0]);
    expect(result.current.data).toEqual(fromBookingLookup);
  });

  it('serviço do agendamento já em cache vence o seed do perfil', () => {
    const findService = vi.spyOn(bookingRepository, 'findService');
    const client = seededClient();
    const existing = { ...toStoreService(serviceDto), storeId: STORE_ID, storeName: 'Nome já em cache' };
    client.setQueryData(bookingKeys.service(STORE_ID, SERVICE_ID), existing, { updatedAt: NOW - 500 });

    const { result } = renderHook(() => useBookingServiceQuery(STORE_ID, SERVICE_ID, true), {
      wrapper: makeWrapper(client),
    });

    expect(result.current.data).toBe(existing);
    expect(result.current.dataUpdatedAt).toBe(NOW - 500);
    expect(findService).not.toHaveBeenCalled();
  });

  it('sem cache do perfil: procura o serviço nas páginas da loja', async () => {
    const found = { ...toStoreService(serviceDto), storeId: STORE_ID, storeName: 'Loja' };
    const findService = vi.spyOn(bookingRepository, 'findService').mockResolvedValue(found);

    const { result } = renderHook(() => useBookingServiceQuery(STORE_ID, SERVICE_ID, true), {
      wrapper: makeWrapper(createQueryClient()),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(findService).toHaveBeenCalledExactlyOnceWith(STORE_ID, SERVICE_ID);
  });

  it('desligada (ids fora do formato): não semeia nem busca', () => {
    const findService = vi.spyOn(bookingRepository, 'findService');

    const { result } = renderHook(() => useBookingServiceQuery(STORE_ID, SERVICE_ID, false), {
      wrapper: makeWrapper(seededClient()),
    });

    expect(result.current.data).toBeUndefined();
    expect(findService).not.toHaveBeenCalled();
  });
});

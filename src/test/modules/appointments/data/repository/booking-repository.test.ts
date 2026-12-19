import { ApiError } from '@/data/datasource/api-error';
import { bookingDatasource } from '@/modules/appointments/data/datasource/booking-datasource';
import type { AvailabilityDto } from '@/modules/appointments/data/dtos/availability-dto';
import type { BookingServiceDto } from '@/modules/appointments/data/dtos/booking-service-dto';
import {
  bookingRepository,
  toAvailability,
  toBookingService,
  toServiceProfessionals,
} from '@/modules/appointments/data/repository/booking-repository';
import { makeServiceDto, SERVICE_ID, serviceDto, STORE_ID, STORE_PHOTO_SRC, STORE_PHOTO_URL } from '@/test/support/stores';

vi.mock('@/modules/appointments/data/datasource/booking-datasource');

const listServices = vi.mocked(bookingDatasource.listServices);
const listProfessionals = vi.mocked(bookingDatasource.listProfessionals);
const getAvailability = vi.mocked(bookingDatasource.getAvailability);

function page(items: BookingServiceDto[], pageIndex: number, totalPages: number) {
  return { items, page: pageIndex, size: 50, total_items: totalPages * 50, total_pages: totalPages };
}

const availabilityDto: AvailabilityDto = {
  time_zone: 'America/Sao_Paulo',
  days: [
    { date: '2026-12-01', slots: [{ starts_at: '2026-12-01T12:00:00Z', ends_at: '2026-12-01T12:45:00Z', local_time: '09:00' }] },
    { date: '2026-12-02', slots: [] },
  ],
};

const invalid = expect.objectContaining({ code: 'INVALID_RESPONSE' });

describe('bookingRepository', () => {
  describe('findService', () => {
    it('acha o servico na pagina 2 (para de ler ao achar)', async () => {
      listServices
        .mockResolvedValueOnce(page([makeServiceDto(1)], 0, 3))
        .mockResolvedValueOnce(page([makeServiceDto(2), serviceDto], 1, 3));

      const service = await bookingRepository.findService(STORE_ID, SERVICE_ID);

      expect(service).toEqual({
        id: SERVICE_ID,
        storeId: STORE_ID,
        storeName: 'Loja Demo Pet App',
        type: 'BATH',
        name: 'Banho',
        priceCents: 5490,
        durationMinutes: 45,
        acceptedSizes: ['SMALL', 'MID', 'BIG'],
      });
      expect(listServices.mock.calls).toEqual([
        [STORE_ID, 0],
        [STORE_ID, 1],
      ]);
    });

    it('fora das paginas → SERVICE_NOT_FOUND 404, sem ler alem de total_pages', async () => {
      listServices.mockResolvedValueOnce(page([makeServiceDto(1)], 0, 1));

      await expect(bookingRepository.findService(STORE_ID, SERVICE_ID)).rejects.toMatchObject({
        status: 404,
        code: 'SERVICE_NOT_FOUND',
      });
      expect(listServices).toHaveBeenCalledTimes(1);
    });

    it('le no maximo 4 paginas', async () => {
      listServices.mockImplementation(async (_store, pageIndex) => page([makeServiceDto(pageIndex + 10)], pageIndex, 9));

      await expect(bookingRepository.findService(STORE_ID, SERVICE_ID)).rejects.toBeInstanceOf(ApiError);
      expect(listServices).toHaveBeenCalledTimes(4);
    });

    it('erro da loja (STORE_NOT_FOUND) passa adiante', async () => {
      const error = new ApiError({ status: 404, code: 'STORE_NOT_FOUND', message: 'Loja não encontrada.' });
      listServices.mockRejectedValueOnce(error);

      await expect(bookingRepository.findService(STORE_ID, SERVICE_ID)).rejects.toBe(error);
    });
  });

  it('servico: accepted_sizes ausente/null = todos, [] = invalido, desconhecidos saem', () => {
    expect(toBookingService({ ...serviceDto, accepted_sizes: null }).acceptedSizes).toEqual(['SMALL', 'MID', 'BIG']);
    expect(toBookingService({ ...serviceDto, accepted_sizes: ['BIG', 'HUGE', 'SMALL'] }).acceptedSizes).toEqual(['SMALL', 'BIG']);
    expect(() => toBookingService({ ...serviceDto, accepted_sizes: [] })).toThrow(invalid);
  });

  it.each([
    ['sem loja', { store: null }],
    ['preco zero', { price_cents: 0 }],
    ['duracao fracionada', { duration_minutes: 1.5 }],
    ['sem nome', { name: ' ' }],
  ])('servico fora do contrato (%s) → INVALID_RESPONSE', (_label, patch) => {
    expect(() => toBookingService({ ...serviceDto, ...patch } as unknown as BookingServiceDto)).toThrow(invalid);
  });

  it('disponibilidade valida vira dias com horarios', async () => {
    getAvailability.mockResolvedValueOnce(availabilityDto);
    const params = { storeId: STORE_ID, serviceId: SERVICE_ID, professionalId: null, from: '2026-12-01', to: '2026-12-15' };

    await expect(bookingRepository.getAvailability(params)).resolves.toEqual({
      days: [
        { date: '2026-12-01', slots: [{ startsAt: '2026-12-01T12:00:00Z', endsAt: '2026-12-01T12:45:00Z', localTime: '09:00' }] },
        { date: '2026-12-02', slots: [] },
      ],
    });
    expect(getAvailability).toHaveBeenCalledWith(params);
  });

  it.each([
    ['outro fuso', { ...availabilityDto, time_zone: 'UTC' }],
    ['sem dias', { time_zone: 'America/Sao_Paulo' }],
    ['data ilegivel', { ...availabilityDto, days: [{ date: '01/12/2026', slots: [] }] }],
    ['hora local ilegivel', { ...availabilityDto, days: [{ date: '2026-12-01', slots: [{ starts_at: '2026-12-01T12:00:00Z', ends_at: '2026-12-01T12:45:00Z', local_time: '9h' }] }] }],
    ['instante ilegivel', { ...availabilityDto, days: [{ date: '2026-12-01', slots: [{ starts_at: 'ontem', ends_at: '2026-12-01T12:45:00Z', local_time: '09:00' }] }] }],
    ['corpo nulo', null],
  ])('disponibilidade fora do contrato (%s) → INVALID_RESPONSE', (_label, dto) => {
    expect(() => toAvailability(dto as unknown as AvailabilityDto)).toThrow(invalid);
  });

  it('profissionais: modo desconhecido ou ausente = OFF sem itens; ON valida id e nome', async () => {
    listProfessionals.mockResolvedValueOnce({
      professional_mode: 'ON',
      items: [{ id: '9f0f0000-0000-4000-8000-000000000001', name: 'Carla', image_url: STORE_PHOTO_URL }],
    });

    await expect(bookingRepository.listProfessionals(STORE_ID, SERVICE_ID)).resolves.toEqual({
      mode: 'ON',
      items: [{ id: '9f0f0000-0000-4000-8000-000000000001', name: 'Carla', imageUrl: STORE_PHOTO_SRC }],
    });
    expect(toServiceProfessionals({ professional_mode: 'MAYBE', items: [{ id: 'x', name: 'y', image_url: null }] })).toEqual({
      mode: 'OFF',
      items: [],
    });
    expect(() => toServiceProfessionals({ professional_mode: 'ON', items: [{ id: '', name: 'Carla', image_url: null }] })).toThrow(invalid);
  });
});

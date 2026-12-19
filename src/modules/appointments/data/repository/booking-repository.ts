import { ApiError, INVALID_RESPONSE, SERVICE_NOT_FOUND } from '@/data/datasource/api-error';
import { UNKNOWN_ERROR_MESSAGE } from '@/data/datasource/to-api-error';
import { isPetSize, PET_SIZES, sortPetSizes, type PetSize } from '@/data/models/pet-size';
import { toImageUrl } from '@/data/repository/image-url';
import { SAO_PAULO_TIME_ZONE } from '@/shared/utils/sao-paulo-time';

import { bookingDatasource } from '../datasource/booking-datasource';
import type { AvailabilityDto } from '../dtos/availability-dto';
import type { BookingServiceDto, BookingServicePageDto } from '../dtos/booking-service-dto';
import type { ServiceProfessionalsDto } from '../dtos/professional-dto';
import type { Availability, AvailabilityParams, Slot } from '../models/availability';
import type { BookingService, BookingServicePage } from '../models/booking-service';
import type { Professional, ServiceProfessionals } from '../models/professional';

// Teto de páginas lidas para achar o serviço (50 por página: lojas com mais de 200 serviços não são achadas)
export const SERVICE_LOOKUP_MAX_PAGES = 4;
export const SERVICE_NOT_FOUND_MESSAGE = 'Serviço não encontrado.';

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const LOCAL_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

function invalidResponse(): ApiError {
  return new ApiError({ status: null, code: INVALID_RESPONSE, message: UNKNOWN_ERROR_MESSAGE });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFilled(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

// accepted_sizes (API-032): ausente/null = todos; [] ou não-lista = inválido; desconhecidos saem (mesma regra da WC-004)
function toAcceptedSizes(value: unknown): PetSize[] {
  if (value === undefined || value === null) return [...PET_SIZES];
  if (!Array.isArray(value) || value.length === 0) throw invalidResponse();
  return sortPetSizes(value.filter(isPetSize));
}

export function toBookingService(dto: BookingServiceDto): BookingService {
  if (!isRecord(dto) || !isFilled(dto.id) || !isFilled(dto.name) || typeof dto.type !== 'string') throw invalidResponse();
  const store: unknown = dto.store;
  if (!isRecord(store) || !isFilled(store.id) || !isFilled(store.name)) throw invalidResponse();
  const { price_cents: priceCents, duration_minutes: durationMinutes } = dto;
  if (!isPositiveInteger(priceCents) || !isPositiveInteger(durationMinutes)) throw invalidResponse();
  return {
    id: dto.id,
    storeId: store.id,
    storeName: store.name,
    type: dto.type,
    name: dto.name,
    priceCents,
    durationMinutes,
    acceptedSizes: toAcceptedSizes(dto.accepted_sizes),
  };
}

export function toBookingServicePage(dto: BookingServicePageDto): BookingServicePage {
  if (!isRecord(dto) || !Array.isArray(dto.items) || !isCount(dto.total_pages)) throw invalidResponse();
  return { items: dto.items.map(toBookingService), totalPages: dto.total_pages };
}

function toSlot(value: unknown): Slot {
  if (!isRecord(value)) throw invalidResponse();
  const { starts_at: startsAt, ends_at: endsAt, local_time: localTime } = value;
  const isValid =
    isFilled(startsAt) &&
    isFilled(endsAt) &&
    !Number.isNaN(Date.parse(startsAt)) &&
    !Number.isNaN(Date.parse(endsAt)) &&
    typeof localTime === 'string' &&
    LOCAL_TIME_PATTERN.test(localTime);
  if (!isValid) throw invalidResponse();
  return { startsAt, endsAt, localTime };
}

// Fora do contrato (outro fuso, data ou hora ilegível): falha em vez de mostrar horário errado
export function toAvailability(dto: AvailabilityDto): Availability {
  if (!isRecord(dto) || dto.time_zone !== SAO_PAULO_TIME_ZONE || !Array.isArray(dto.days)) throw invalidResponse();
  return {
    days: dto.days.map((day: unknown) => {
      if (!isRecord(day) || typeof day.date !== 'string' || !ISO_DATE_PATTERN.test(day.date) || !Array.isArray(day.slots)) {
        throw invalidResponse();
      }
      return { date: day.date, slots: day.slots.map(toSlot) };
    }),
  };
}

// id e nome comandam a escolha: sem eles a resposta é inválida. A foto é só exibição
function toProfessional(value: unknown): Professional {
  if (!isRecord(value) || !isFilled(value.id) || !isFilled(value.name)) throw invalidResponse();
  const { image_url: imageUrl } = value;
  return { id: value.id, name: value.name, imageUrl: isFilled(imageUrl) ? toImageUrl(imageUrl) : null };
}

// Modo ausente ou desconhecido conta como OFF (e os itens são ignorados)
export function toServiceProfessionals(dto: ServiceProfessionalsDto): ServiceProfessionals {
  if (!isRecord(dto)) throw invalidResponse();
  if (dto.professional_mode !== 'ON') return { mode: 'OFF', items: [] };
  const items: unknown = dto.items;
  if (!Array.isArray(items)) throw invalidResponse();
  return { mode: 'ON', items: items.map(toProfessional) };
}

function serviceNotFound(): ApiError {
  return new ApiError({ status: 404, code: SERVICE_NOT_FOUND, message: SERVICE_NOT_FOUND_MESSAGE });
}

export const bookingRepository = {
  // Sem GET /services/{id} público: procura o id nas páginas da loja (até 4); fora delas = SERVICE_NOT_FOUND
  async findService(storeId: string, serviceId: string): Promise<BookingService> {
    for (let page = 0; page < SERVICE_LOOKUP_MAX_PAGES; page += 1) {
      const result = toBookingServicePage(await bookingDatasource.listServices(storeId, page));
      const found = result.items.find((service) => service.id === serviceId);
      if (found) return found;
      if (page + 1 >= result.totalPages) break;
    }
    throw serviceNotFound();
  },

  async listProfessionals(storeId: string, serviceId: string): Promise<ServiceProfessionals> {
    return toServiceProfessionals(await bookingDatasource.listProfessionals(storeId, serviceId));
  },

  async getAvailability(params: AvailabilityParams): Promise<Availability> {
    return toAvailability(await bookingDatasource.getAvailability(params));
  },
};

import { ApiError, INVALID_RESPONSE } from '@/data/datasource/api-error';
import { appointmentsDatasource } from '@/data/datasource/appointments-datasource';
import { UNKNOWN_ERROR_MESSAGE } from '@/data/datasource/to-api-error';
import type { CreateAppointmentRequestDto, PetAppointmentPageDto } from '@/data/dtos/appointment-dto';
import type {
  Appointment,
  AppointmentCanceller,
  AppointmentListParams,
  AppointmentPage,
  AppointmentStatus,
  CreateAppointmentInput,
} from '@/data/models/appointment';
import type { PetAppointment } from '@/data/models/pet-appointment';

// Agenda do pet: páginas do máximo do contrato, até um teto (o servidor segue como rede de segurança, 409)
export const PET_SCHEDULE_PAGE_SIZE = 50;
export const PET_SCHEDULE_MAX_PAGES = 4;
// Contrato do serviço (services.md): duração de 1 min a 24 h
const MAX_DURATION_MINUTES = 1440;

function invalidResponse(): ApiError {
  return new ApiError({ status: null, code: INVALID_RESPONSE, message: UNKNOWN_ERROR_MESSAGE });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFilled(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

function isInstant(value: unknown): value is string {
  return typeof value === 'string' && value !== '' && !Number.isNaN(Date.parse(value));
}

// O backend pode ganhar estados novos: a tela não quebra e mostra "Status indisponível"
function toStatus(value: unknown): AppointmentStatus {
  return value === 'SCHEDULED' || value === 'COMPLETED' || value === 'CANCELLED' ? value : 'UNKNOWN';
}

function toCanceller(value: unknown): AppointmentCanceller | null {
  return value === 'CUSTOMER' || value === 'STORE' ? value : null;
}

// Campos só de exibição: ausente, null ou fora do formato viram null, nunca INVALID_RESPONSE
function toProfessional(value: unknown): Appointment['professional'] {
  if (!isRecord(value) || !isFilled(value.name)) return null;
  return { id: isFilled(value.id) ? value.id : null, name: value.name };
}

function toNullableText(value: unknown): string | null {
  return isFilled(value) ? value : null;
}

// Único lugar que monta o corpo do POST (nomes do fio): professional_id só com escolha, customer_note só com texto
export function toCreateAppointmentRequestDto(input: CreateAppointmentInput): CreateAppointmentRequestDto {
  return {
    service_id: input.serviceId,
    pet_id: input.petId,
    starts_at: input.startsAt,
    ...(input.professionalId !== null ? { professional_id: input.professionalId } : {}),
    ...(input.customerNote !== null ? { customer_note: input.customerNote } : {}),
  };
}

// Resposta fora do contrato (corpo não objeto, ids, preço, duração, instantes): falha em vez de inventar um padrão
export function toAppointment(value: unknown): Appointment {
  if (!isRecord(value)) throw invalidResponse();
  const { store, service, pet } = value;
  if (!isRecord(store) || !isRecord(service) || !isRecord(pet)) throw invalidResponse();
  if (!isFilled(value.id) || !isFilled(store.id) || !isFilled(store.name)) throw invalidResponse();
  if (!isFilled(service.id) || !isFilled(service.name) || !isFilled(pet.name)) throw invalidResponse();
  if (pet.id !== null && !isFilled(pet.id)) throw invalidResponse();
  const priceCents = service.price_cents;
  const durationMinutes = service.duration_minutes;
  const isPriceValid = typeof priceCents === 'number' && Number.isSafeInteger(priceCents) && priceCents > 0;
  const isDurationValid =
    typeof durationMinutes === 'number' &&
    Number.isSafeInteger(durationMinutes) &&
    durationMinutes >= 1 &&
    durationMinutes <= MAX_DURATION_MINUTES;
  if (service.currency !== 'BRL' || !isPriceValid || !isDurationValid) throw invalidResponse();
  if (!isInstant(value.starts_at) || !isInstant(value.ends_at)) throw invalidResponse();
  return {
    id: value.id,
    status: toStatus(value.status),
    cancelledBy: toCanceller(value.cancelled_by),
    startsAt: value.starts_at,
    endsAt: value.ends_at,
    store: { id: store.id, name: store.name },
    service: {
      id: service.id,
      name: service.name,
      priceCents,
      durationMinutes,
      imageUrl: toNullableText(service.image_url),
    },
    pet: { id: pet.id, name: pet.name },
    professional: toProfessional(value.professional),
    customerNote: toNullableText(value.customer_note),
  };
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

// Página da Agenda (WC-007): corpo, contadores ou qualquer item fora do contrato falham fechado (a lista é a tela
// inteira: nunca mostrar meia página como se fosse completa)
export function toAppointmentPage(value: unknown): AppointmentPage {
  if (!isRecord(value) || !Array.isArray(value.items)) throw invalidResponse();
  const { page, total_items: totalItems, total_pages: totalPages } = value;
  if (!isCount(page) || !isCount(totalItems) || !isCount(totalPages)) throw invalidResponse();
  return { items: (value.items as unknown[]).map(toAppointment), page, totalItems, totalPages };
}

// Item ilegível sai (é só um filtro de conveniência): nunca derruba a lista
export function toPetAppointment(value: unknown): PetAppointment | null {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.status !== 'string') return null;
  if (!isInstant(value.starts_at) || !isInstant(value.ends_at)) return null;
  const pet = value.pet;
  const petId = isRecord(pet) && typeof pet.id === 'string' ? pet.id : null;
  return { id: value.id, status: value.status, startsAt: value.starts_at, endsAt: value.ends_at, petId };
}

function readPage(dto: PetAppointmentPageDto): { items: PetAppointment[]; totalPages: number } {
  if (!isRecord(dto) || !Array.isArray(dto.items)) throw invalidResponse();
  const totalPages = Number.isSafeInteger(dto.total_pages) && dto.total_pages >= 0 ? dto.total_pages : 1;
  const items = (dto.items as unknown[]).map(toPetAppointment).filter((item): item is PetAppointment => item !== null);
  return { items, totalPages };
}

export const appointmentsRepository = {
  async create(input: CreateAppointmentInput): Promise<Appointment> {
    return toAppointment(await appointmentsDatasource.create(toCreateAppointmentRequestDto(input)));
  },

  async get(id: string): Promise<Appointment> {
    return toAppointment(await appointmentsDatasource.get(id));
  },

  async list({ scope, page, size }: AppointmentListParams): Promise<AppointmentPage> {
    return toAppointmentPage(await appointmentsDatasource.list({ scope, page, size }));
  },

  async cancel(id: string): Promise<Appointment> {
    return toAppointment(await appointmentsDatasource.cancel(id));
  },

  // Próximos agendamentos de um pet, em páginas lidas em sequência (até 4), sem repetir o mesmo id
  async listPetUpcoming(petId: string): Promise<PetAppointment[]> {
    const byId = new Map<string, PetAppointment>();
    let totalPages = 1;
    for (let page = 0; page < totalPages && page < PET_SCHEDULE_MAX_PAGES; page += 1) {
      const result = readPage(await appointmentsDatasource.listPetUpcoming(petId, page, PET_SCHEDULE_PAGE_SIZE));
      for (const item of result.items) if (!byId.has(item.id)) byId.set(item.id, item);
      totalPages = result.totalPages;
    }
    return [...byId.values()];
  },
};

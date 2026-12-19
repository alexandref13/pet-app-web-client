import { ApiError, INVALID_RESPONSE } from '@/data/datasource/api-error';
import { UNKNOWN_ERROR_MESSAGE } from '@/data/datasource/to-api-error';

import { appointmentsDatasource } from '../datasource/appointments-datasource';
import type { PetAppointmentPageDto } from '../dtos/pet-appointment-dto';
import type { PetAppointment } from '../models/pet-appointment';

// Agenda do pet: páginas do máximo do contrato, até um teto (o servidor segue como rede de segurança, 409)
export const PET_SCHEDULE_PAGE_SIZE = 50;
export const PET_SCHEDULE_MAX_PAGES = 4;

function invalidResponse(): ApiError {
  return new ApiError({ status: null, code: INVALID_RESPONSE, message: UNKNOWN_ERROR_MESSAGE });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isInstant(value: unknown): value is string {
  return typeof value === 'string' && value !== '' && !Number.isNaN(Date.parse(value));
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

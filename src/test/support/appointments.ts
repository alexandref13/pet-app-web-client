import { ApiError } from '@/data/datasource/api-error';
import type { AppointmentDto, AppointmentPageDto } from '@/data/dtos/appointment-dto';

import { PET_ID } from './pets';
import { SERVICE_ID, STORE_ID } from './stores';

// Agendamento fictício no formato do contrato (../backend/docs/api/appointments.md#appointment-object):
// Banho na Loja Demo, Thor, sábado 5/12/2026 das 10:30 às 11:15 de São Paulo
export const APPOINTMENT_ID = '1a2b3c4d-0000-4000-8000-000000000001';
export const CONFLICT_APPOINTMENT_ID = '1a2b3c4d-0000-4000-8000-000000000002';

export function appointmentDto(patch: Partial<AppointmentDto> = {}): AppointmentDto {
  return {
    id: APPOINTMENT_ID,
    status: 'SCHEDULED',
    cancelled_by: null,
    starts_at: '2026-12-05T13:30:00Z',
    ends_at: '2026-12-05T14:15:00Z',
    store: { id: STORE_ID, name: 'Loja Demo Pet App' },
    service: {
      id: SERVICE_ID,
      type: 'BATH',
      name: 'Banho',
      price_cents: 5490,
      currency: 'BRL',
      duration_minutes: 45,
      image_url: null,
    },
    pet: { id: PET_ID, name: 'Thor', size: 'BIG' },
    professional: null,
    customer_note: null,
    created_at: '2026-12-01T12:00:00.204551Z',
    ...patch,
  };
}

export function appointmentNotFoundError(): ApiError {
  return new ApiError({ status: 404, code: 'APPOINTMENT_NOT_FOUND', message: 'Agendamento não encontrado.' });
}

// Agendamento numerado (id UUID distinto) para listas da Agenda (WC-007)
export function makeAppointmentDto(index: number, patch: Partial<AppointmentDto> = {}): AppointmentDto {
  return appointmentDto({ id: `1a2b3c4d-0000-4000-8000-${String(index + 100).padStart(12, '0')}`, ...patch });
}

type AppointmentPageOptions = { page?: number; totalItems?: number; totalPages?: number };

// Página de GET /me/appointments (size 20, como a Agenda pede)
export function appointmentPageDto(
  items: AppointmentDto[],
  { page = 0, totalItems = items.length, totalPages = items.length > 0 ? 1 : 0 }: AppointmentPageOptions = {},
): AppointmentPageDto {
  return { items, page, size: 20, total_items: totalItems, total_pages: totalPages };
}

export function appointmentNotCancellableError(): ApiError {
  return new ApiError({
    status: 409,
    code: 'APPOINTMENT_NOT_CANCELLABLE',
    message: 'Este agendamento não pode mais ser cancelado.',
  });
}

// Promessa resolvida por fora (requisição em andamento num teste)
export function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  return { promise, resolve, reject };
}

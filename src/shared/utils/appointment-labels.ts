import type { Appointment } from '@/data/models/appointment';
import type { StatusTone } from '@/shared/components/StatusBadge/StatusBadge';
import { formatShortDate } from '@/shared/utils/civil-date-labels';
import { toSaoPauloDateTime, type SaoPauloDateTime } from '@/shared/utils/sao-paulo-time';

// Rótulos de um agendamento do cliente (porta de mobile/.../appointment-formatters.ts), lidos pelo agendamento
// (confirmado, WC-017), pela Agenda (WC-007) e pelo Início (WC-012)
export const SCHEDULED_LABEL = 'Agendado';
export const COMPLETED_LABEL = 'Concluído';
export const CANCELLED_BY_CUSTOMER_LABEL = 'Cancelado pelo cliente';
export const CANCELLED_BY_STORE_LABEL = 'Cancelado pela loja';
export const CANCELLED_LABEL = 'Cancelado';
export const UNKNOWN_STATUS_LABEL = 'Status indisponível';

export function statusTone(appointment: Pick<Appointment, 'status'>): StatusTone {
  if (appointment.status === 'CANCELLED') return 'danger';
  return appointment.status === 'UNKNOWN' ? 'neutral' : 'success';
}

export function statusLabel(appointment: Pick<Appointment, 'status' | 'cancelledBy'>): string {
  if (appointment.status === 'SCHEDULED') return SCHEDULED_LABEL;
  if (appointment.status === 'COMPLETED') return COMPLETED_LABEL;
  if (appointment.status === 'UNKNOWN') return UNKNOWN_STATUS_LABEL;
  if (appointment.cancelledBy === 'CUSTOMER') return CANCELLED_BY_CUSTOMER_LABEL;
  if (appointment.cancelledBy === 'STORE') return CANCELLED_BY_STORE_LABEL;
  return CANCELLED_LABEL;
}

// Instante da API → data civil e hora de São Paulo. O repository garante instantes válidos; o fallback só evita
// quebrar a tela
export function toAppointmentDateTime(instant: string): SaoPauloDateTime {
  return toSaoPauloDateTime(instant) ?? { date: instant, time: instant };
}

// "Sáb, 5 dez" (São Paulo)
export function appointmentShortDateLabel(instant: string): string {
  return formatShortDate(toAppointmentDateTime(instant).date);
}

// "10:30" (São Paulo)
export function appointmentTimeLabel(instant: string): string {
  return toAppointmentDateTime(instant).time;
}

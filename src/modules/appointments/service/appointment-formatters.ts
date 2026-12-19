import type { Appointment } from '@/data/models/appointment';
import type { Pet } from '@/data/models/pet';
import type { StatusTone } from '@/shared/components/StatusBadge/StatusBadge';
import { formatDuration } from '@/shared/utils/duration';
import { formatCents } from '@/shared/utils/money';
import { PET_SIZE_LABELS } from '@/shared/utils/pet-sizes';
import { toSaoPauloDateTime } from '@/shared/utils/sao-paulo-time';
import type { BookingSlot, ProfessionalChoice } from '@/store/use-booking-draft-store';

import type { BookingService } from '../data/models/booking-service';

import { formatDayMonthNumeric, formatShortDate, formatWeekdayDayMonthCapitalized } from './booking-formatters';
import { professionalSummaryValue } from './booking-professional';
import type { PetScheduleConflict } from './pet-schedule-conflict';

// Status (porta de mobile/.../appointment-formatters.ts; a Agenda, WC-007, reusa)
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

// O repository garante instantes válidos; o fallback só evita quebrar a tela
function saoPaulo(instant: string): { date: string; time: string } {
  return toSaoPauloDateTime(instant) ?? { date: instant, time: instant };
}

// "09:00 às 09:45"
export function timeRangeLabel(startTime: string, endTime: string): string {
  return `${startTime} às ${endTime}`;
}

// Aviso do 409 PET_SCHEDULE_CONFLICT. Sem artigo antes do pet e "na loja X": o site não sabe o gênero de nenhum dos
// dois. A data só entra quando o agendamento em conflito começa em outro dia (em São Paulo)
export function petScheduleConflictMessage(
  petName: string,
  conflict: PetScheduleConflict | null,
  selectedDate: string,
): string {
  const suffix = 'Escolha outro horário.';
  if (!conflict) return `${petName} já tem um agendamento nesse horário. ${suffix}`;
  const start = saoPaulo(conflict.startsAt);
  const end = saoPaulo(conflict.endsAt);
  const range = timeRangeLabel(start.time, end.time);
  const place = `na loja ${conflict.storeName}`;
  const when =
    start.date === selectedDate
      ? `das ${range} ${place}`
      : `em ${formatDayMonthNumeric(start.date)}, das ${range}, ${place}`;
  return `${petName} já tem um agendamento ${when}. ${suffix}`;
}

// "Thor · Golden Retriever, grande" (raça só quando há)
export function petSummaryValue(pet: Pick<Pet, 'name' | 'breed' | 'size'>): string {
  const breed = pet.breed.trim();
  const size = PET_SIZE_LABELS[pet.size].toLowerCase();
  return `${pet.name} · ${breed ? `${breed}, ` : ''}${size}`;
}

export type ConfirmSummaryView = {
  serviceName: string;
  // "<Loja> · <duração>"
  serviceDetail: string;
  // "Sábado, 5 de dezembro · 10:30 às 11:15"
  whenValue: string;
  petValue: string;
  // null = sem linha (loja sem a escolha)
  professionalValue: string | null;
  priceLabel: string;
};

type ConfirmSummaryInput = {
  service: BookingService;
  pet: Pick<Pet, 'name' | 'breed' | 'size'>;
  date: string;
  slot: BookingSlot;
  professional: ProfessionalChoice | null;
};

// Cartão do passo 3: o fim vem do ends_at do horário escolhido (em São Paulo)
export function toConfirmSummaryView({ service, pet, date, slot, professional }: ConfirmSummaryInput): ConfirmSummaryView {
  return {
    serviceName: service.name,
    serviceDetail: `${service.storeName} · ${formatDuration(service.durationMinutes)}`,
    whenValue: `${formatWeekdayDayMonthCapitalized(date)} · ${timeRangeLabel(slot.localTime, saoPaulo(slot.endsAt).time)}`,
    petValue: petSummaryValue(pet),
    professionalValue: professionalSummaryValue(professional),
    priceLabel: formatCents(service.priceCents),
  };
}

export type ConfirmedAppointmentView = {
  // "<Serviço> · <Pet>"
  title: string;
  // "<Loja> · com Carla" (sem "com" sem profissional)
  subtitle: string;
  statusLabel: string;
  statusTone: StatusTone;
  // "Sáb, 5 dez" · "10:30" · "R$ 54,90"
  dateLabel: string;
  timeLabel: string;
  priceLabel: string;
};

export function toConfirmedAppointmentView(appointment: Appointment): ConfirmedAppointmentView {
  const start = saoPaulo(appointment.startsAt);
  const withProfessional = appointment.professional ? ` · com ${appointment.professional.name}` : '';
  return {
    title: `${appointment.service.name} · ${appointment.pet.name}`,
    subtitle: `${appointment.store.name}${withProfessional}`,
    statusLabel: statusLabel(appointment),
    statusTone: statusTone(appointment),
    dateLabel: formatShortDate(start.date),
    timeLabel: start.time,
    priceLabel: formatCents(appointment.service.priceCents),
  };
}

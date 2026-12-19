import type { Appointment } from '@/data/models/appointment';
import type { Pet } from '@/data/models/pet';
import type { StatusTone } from '@/shared/components/StatusBadge/StatusBadge';
import {
  appointmentShortDateLabel,
  statusLabel,
  statusTone,
  toAppointmentDateTime,
} from '@/shared/utils/appointment-labels';
import {
  formatDayMonthNumeric,
  formatDayMonthPadded,
  formatWeekdayDayMonthCapitalized,
  formatWeekdayDayMonthYear,
  formatWeekdayDayMonthYearCapitalized,
  formatWeekdayShort,
} from '@/shared/utils/civil-date-labels';
import { formatDuration } from '@/shared/utils/duration';
import { formatCents } from '@/shared/utils/money';
import { PET_SIZE_LABELS } from '@/shared/utils/pet-sizes';
import type { BookingSlot, ProfessionalChoice } from '@/store/use-booking-draft-store';

import type { BookingService } from '../data/models/booking-service';

import {
  CUSTOMER_NOTE_ROW_LABEL,
  DURATION_ROW_LABEL,
  PET_ROW_LABEL,
  PRICE_ROW_LABEL,
  PROFESSIONAL_ROW_LABEL,
  SERVICE_ROW_LABEL,
  STORE_ROW_LABEL,
} from './agenda-copy';
import { professionalSummaryValue } from './booking-professional';
import type { PetScheduleConflict } from './pet-schedule-conflict';

// Status e datas curtas ficam em src/shared/utils/appointment-labels.ts (Agenda, confirmado e Início)
const saoPaulo = toAppointmentDateTime;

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
    title: appointmentTitle(appointment),
    subtitle: `${appointment.store.name}${withProfessional}`,
    statusLabel: statusLabel(appointment),
    statusTone: statusTone(appointment),
    dateLabel: appointmentShortDateLabel(appointment.startsAt),
    timeLabel: start.time,
    priceLabel: formatCents(appointment.service.priceCents),
  };
}

// "<Serviço> · <Pet>" (título do cartão da Agenda, do detalhe e do confirmado)
function appointmentTitle(appointment: Appointment): string {
  return `${appointment.service.name} · ${appointment.pet.name}`;
}

export type AppointmentListItemView = {
  id: string;
  // "Banho · Thor" (texto do link)
  title: string;
  // Bloco de data (decorativo, aria-hidden): "SÁB" e "05/12"
  weekdayLabel: string;
  dayLabel: string;
  // "10:30 · Loja Demo" (+ " · Carla" com profissional)
  metaLabel: string;
  // Só para o leitor de tela, depois do título (o nome do link começa pelo texto visível, WCAG 2.5.3):
  // ", sábado, 5 de dezembro de 2026 às 10:30"
  accessibleDateSuffix: string;
  statusLabel: string;
  statusTone: StatusTone;
};

// Linha da Agenda (WC-007, A2): o selo aparece para todo status, inclusive "Agendado"
export function toAppointmentListItemView(appointment: Appointment): AppointmentListItemView {
  const start = saoPaulo(appointment.startsAt);
  const meta = [start.time, appointment.store.name, ...(appointment.professional ? [appointment.professional.name] : [])];
  return {
    id: appointment.id,
    title: appointmentTitle(appointment),
    weekdayLabel: formatWeekdayShort(start.date).toUpperCase(),
    dayLabel: formatDayMonthPadded(start.date),
    metaLabel: meta.join(' · '),
    accessibleDateSuffix: `, ${formatWeekdayDayMonthYear(start.date)} às ${start.time}`,
    statusLabel: statusLabel(appointment),
    statusTone: statusTone(appointment),
  };
}

export type AppointmentInfoRowId = 'service' | 'store' | 'pet' | 'professional' | 'duration' | 'price' | 'note';

export type AppointmentInfoRow = { id: AppointmentInfoRowId; label: string; value: string };

export type AppointmentDetailView = {
  title: string;
  statusLabel: string;
  statusTone: StatusTone;
  // Página atual da trilha: "Sáb, 5 dez"
  breadcrumbLabel: string;
  // Cartão de destaque: "Sábado, 5 de dezembro de 2026" e "10:30 às 11:15"
  dateLabel: string;
  timeLabel: string;
  storeId: string;
  rows: AppointmentInfoRow[];
};

// Detalhe (WC-007): Serviço, Loja, Pet, Profissional (só com profissional), Duração, Valor e, por último, a
// observação do tutor (só com texto)
export function toAppointmentDetailView(appointment: Appointment): AppointmentDetailView {
  const start = saoPaulo(appointment.startsAt);
  const end = saoPaulo(appointment.endsAt);
  const rows: AppointmentInfoRow[] = [
    { id: 'service', label: SERVICE_ROW_LABEL, value: appointment.service.name },
    { id: 'store', label: STORE_ROW_LABEL, value: appointment.store.name },
    { id: 'pet', label: PET_ROW_LABEL, value: appointment.pet.name },
    ...(appointment.professional
      ? [{ id: 'professional' as const, label: PROFESSIONAL_ROW_LABEL, value: appointment.professional.name }]
      : []),
    { id: 'duration', label: DURATION_ROW_LABEL, value: formatDuration(appointment.service.durationMinutes) },
    { id: 'price', label: PRICE_ROW_LABEL, value: formatCents(appointment.service.priceCents) },
    ...(appointment.customerNote ? [{ id: 'note' as const, label: CUSTOMER_NOTE_ROW_LABEL, value: appointment.customerNote }] : []),
  ];
  return {
    title: appointmentTitle(appointment),
    statusLabel: statusLabel(appointment),
    statusTone: statusTone(appointment),
    breadcrumbLabel: appointmentShortDateLabel(appointment.startsAt),
    dateLabel: formatWeekdayDayMonthYearCapitalized(start.date),
    timeLabel: timeRangeLabel(start.time, end.time),
    storeId: appointment.store.id,
    rows,
  };
}

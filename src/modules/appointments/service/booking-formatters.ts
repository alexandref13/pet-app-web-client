import type { Pet } from '@/data/models/pet';
import { PET_SIZES, sortPetSizes, type PetSize } from '@/data/models/pet-size';
import { formatDuration } from '@/shared/utils/duration';
import { nameInitials } from '@/shared/utils/initials';
import { PET_SIZE_LABELS } from '@/shared/utils/pet-sizes';
import type { ProfessionalChoice } from '@/store/use-booking-draft-store';

import type { AvailabilityDay, Slot } from '../data/models/availability';
import type { BookingService } from '../data/models/booking-service';

// Datas civis "AAAA-MM-DD" de São Paulo, formatadas à mão (dia da semana pela conta UTC, nunca o fuso do navegador)
const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;
const WEEKDAY_LONG = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'] as const;
const MONTH_LONG = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const;
const MONTH_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'] as const;
const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export const NO_SLOTS_LABEL = 'Sem horários';

type DateParts = { day: number; month: number; weekday: number };

function parseDate(iso: string): DateParts | null {
  const match = ISO_DATE_PATTERN.exec(iso);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return { day, month, weekday };
}

// "2026-12-05" → "Sáb"
export function formatWeekdayShort(iso: string): string {
  const parts = parseDate(iso);
  return parts ? WEEKDAY_SHORT[parts.weekday] : iso;
}

// "2026-12-05" → "5/12"
export function formatDayMonthNumeric(iso: string): string {
  const parts = parseDate(iso);
  return parts ? `${parts.day}/${parts.month}` : iso;
}

// "2026-12-05" → "5 de dezembro"
export function formatDayMonthLong(iso: string): string {
  const parts = parseDate(iso);
  return parts ? `${parts.day} de ${MONTH_LONG[parts.month - 1]}` : iso;
}

// "2026-12-05" → "sábado, 5 de dezembro"
export function formatWeekdayDayMonth(iso: string): string {
  const parts = parseDate(iso);
  return parts ? `${WEEKDAY_LONG[parts.weekday]}, ${formatDayMonthLong(iso)}` : iso;
}

// "2026-12-05" → "Sábado, 5 de dezembro"
export function formatWeekdayDayMonthCapitalized(iso: string): string {
  const text = formatWeekdayDayMonth(iso);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// "2026-12-05" → "Sáb, 5 dez"
export function formatShortDate(iso: string): string {
  const parts = parseDate(iso);
  return parts ? `${WEEKDAY_SHORT[parts.weekday]}, ${parts.day} ${MONTH_SHORT[parts.month - 1]}` : iso;
}

// Data e hora do resumo: "Sáb, 5 dez · 10:30"
export function formatSlotSummary(iso: string, localTime: string): string {
  return parseDate(iso) ? `${formatShortDate(iso)} · ${localTime}` : localTime;
}

export function slotCountLabel(count: number): string {
  if (count === 0) return NO_SLOTS_LABEL;
  return count === 1 ? '1 horário' : `${count} horários`;
}

// Anúncio do dia escolhido: "3 horários em 5 de dezembro"
export function slotsAnnouncement(count: number, iso: string): string {
  return `${slotCountLabel(count)} em ${formatDayMonthLong(iso)}`;
}

// Porte (MOB-030)
function sizeName(size: PetSize): string {
  return PET_SIZE_LABELS[size].toLowerCase();
}

export function petSizeRejection(size: PetSize): string {
  return `Este serviço não atende porte ${sizeName(size)}`;
}

// "Este serviço atende porte pequeno e médio."; null quando atende todos ou nenhum porte conhecido
export function acceptedSizesHint(sizes: readonly PetSize[]): string | null {
  const sorted = sortPetSizes(sizes);
  if (sorted.length === 0 || sorted.length === PET_SIZES.length) return null;
  return `Este serviço atende porte ${sorted.map(sizeName).join(' e ')}.`;
}

export function isPetSizeAccepted(pet: Pick<Pet, 'size'>, acceptedSizes: readonly PetSize[]): boolean {
  return acceptedSizes.includes(pet.size);
}

export type PetOptionView = {
  id: string;
  name: string;
  // "Golden Retriever · grande"
  subtitle: string;
  photoUrl: string | null;
  initials: string;
  isDisabled: boolean;
  // Motivo do bloqueio (ligado ao rádio por aria-describedby)
  reason: string | null;
};

export function toPetOptionView(pet: Pet, acceptedSizes: readonly PetSize[]): PetOptionView {
  const isAccepted = isPetSizeAccepted(pet, acceptedSizes);
  const breed = pet.breed.trim();
  return {
    id: pet.id,
    name: pet.name,
    subtitle: breed ? `${breed} · ${sizeName(pet.size)}` : PET_SIZE_LABELS[pet.size],
    photoUrl: pet.photoUrl,
    initials: nameInitials(pet.name),
    isDisabled: !isAccepted,
    reason: isAccepted ? null : petSizeRejection(pet.size),
  };
}

// Chip de dia (MOB-018): "Sáb" · "5/12" · "3 horários"; sem horário = desabilitado "Sem horários"
export type DayChipView = {
  value: string;
  weekdayLabel: string;
  dayLabel: string;
  countLabel: string;
  isAvailable: boolean;
  // "sábado, 5 de dezembro, 3 horários"
  accessibleLabel: string;
};

export function toDayChipView(day: AvailabilityDay): DayChipView {
  const countLabel = slotCountLabel(day.slots.length);
  return {
    value: day.date,
    weekdayLabel: formatWeekdayShort(day.date),
    dayLabel: formatDayMonthNumeric(day.date),
    countLabel,
    isAvailable: day.slots.length > 0,
    accessibleLabel: `${formatWeekdayDayMonth(day.date)}, ${countLabel.toLowerCase()}`,
  };
}

// Horários por período (A4): Manhã < 12:00 ≤ Tarde < 18:00 ≤ Noite; períodos vazios saem
export type SlotPeriod = 'morning' | 'afternoon' | 'evening';

const PERIODS: readonly { id: SlotPeriod; label: string; before: string | null }[] = [
  { id: 'morning', label: 'Manhã', before: '12:00' },
  { id: 'afternoon', label: 'Tarde', before: '18:00' },
  { id: 'evening', label: 'Noite', before: null },
];

export type SlotChipView = { value: string; label: string; accessibleLabel: string };
export type SlotGroupView = { id: SlotPeriod; label: string; slots: SlotChipView[] };

function periodOf(localTime: string): SlotPeriod {
  // "HH:mm" compara em ordem alfabética
  return PERIODS.find((period) => period.before === null || localTime < period.before)?.id ?? 'evening';
}

export function toSlotGroups(slots: readonly Slot[], iso: string): SlotGroupView[] {
  const dayLabel = formatWeekdayDayMonth(iso);
  return PERIODS.map((period) => ({
    id: period.id,
    label: period.label,
    slots: slots
      .filter((slot) => periodOf(slot.localTime) === period.id)
      .map((slot) => ({ value: slot.startsAt, label: slot.localTime, accessibleLabel: `${slot.localTime}, ${dayLabel}` })),
  })).filter((group) => group.slots.length > 0);
}

// Subtítulos dos passos (A6): "<Loja> · <Serviço>" e "<Pet> · <Serviço> com <Profissional> · <duração>"
export function petStepSubtitle(service: BookingService): string {
  return `${service.storeName} · ${service.name}`;
}

export function dateStepSubtitle(service: BookingService, petName: string | null, professional: ProfessionalChoice | null): string {
  const withProfessional = professional?.kind === 'chosen' ? ` com ${professional.name}` : '';
  const prefix = petName ? `${petName} · ` : '';
  return `${prefix}${service.name}${withProfessional} · ${formatDuration(service.durationMinutes)}`;
}

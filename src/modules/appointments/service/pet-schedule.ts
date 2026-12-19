import type { PetAppointment } from '../data/models/pet-appointment';

export type Interval = { startsAt: string; endsAt: string };

// Intervalo semiaberto [início, fim): encostar na borda não sobrepõe (um agendamento logo após o outro é permitido)
export function overlapsHalfOpen(a: Interval, b: Interval): boolean {
  const aStart = Date.parse(a.startsAt);
  const aEnd = Date.parse(a.endsAt);
  const bStart = Date.parse(b.startsAt);
  const bEnd = Date.parse(b.endsAt);
  // Instante ilegível nunca esconde horário (o servidor segue como rede de segurança)
  if ([aStart, aEnd, bStart, bEnd].some(Number.isNaN)) return false;
  return aStart < bEnd && bStart < aEnd;
}

// Só agendamentos ativos deste pet bloqueiam (o servidor pode ignorar o filtro por pet)
export function petBusyIntervals(appointments: readonly PetAppointment[], petId: string): Interval[] {
  return appointments
    .filter((appointment) => appointment.status === 'SCHEDULED' && appointment.petId === petId)
    .map(({ startsAt, endsAt }) => ({ startsAt, endsAt }));
}

// Tira os horários que se sobrepõem a algum intervalo ocupado; a mesma referência quando nada sai
export function hidePetConflicts<T extends Interval>(slots: T[], busy: readonly Interval[]): T[] {
  if (busy.length === 0) return slots;
  const free = slots.filter((slot) => !busy.some((interval) => overlapsHalfOpen(slot, interval)));
  return free.length === slots.length ? slots : free;
}

// O mesmo por dia; os dias ficam (um dia pode terminar com slots: []) e a referência muda só se algo mudou
export function hidePetConflictsInDays<D extends { slots: Interval[] }>(days: D[], busy: readonly Interval[]): D[] {
  if (busy.length === 0) return days;
  const result = days.map((day) => {
    const slots = hidePetConflicts(day.slots, busy);
    return slots === day.slots ? day : { ...day, slots };
  });
  return result.every((day, index) => day === days[index]) ? days : result;
}

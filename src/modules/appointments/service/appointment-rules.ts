import type { Appointment } from '@/data/models/appointment';

// Só dá para cancelar o que está agendado e ainda não começou (UNKNOWN nunca). O servidor confere de novo (409)
export function isCancellable(appointment: Pick<Appointment, 'status' | 'startsAt'>, nowMs: number): boolean {
  return appointment.status === 'SCHEDULED' && Date.parse(appointment.startsAt) > nowMs;
}

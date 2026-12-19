// Agendamento que ocupa o horário, como o 409 PET_SCHEDULE_CONFLICT o descreve (appointments.md)
export type PetScheduleConflict = { appointmentId: string; storeName: string; startsAt: string; endsAt: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFilled(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

function isInstant(value: unknown): value is string {
  return isFilled(value) && !Number.isNaN(Date.parse(value));
}

function parseOne(value: unknown): PetScheduleConflict | null {
  if (!isRecord(value)) return null;
  const { appointment_id: appointmentId, store, starts_at: startsAt, ends_at: endsAt } = value;
  if (!isFilled(appointmentId) || !isRecord(store) || !isFilled(store.name)) return null;
  if (!isInstant(startsAt) || !isInstant(endsAt)) return null;
  return { appointmentId, storeName: store.name, startsAt, endsAt };
}

// Item de details: o contrato traz o agendamento em `conflict`; o próprio item é a alternativa
function parseItem(value: unknown): PetScheduleConflict | null {
  if (isRecord(value) && 'conflict' in value) return parseOne(value.conflict) ?? parseOne(value);
  return parseOne(value);
}

// Porta de mobile/.../service/pet-schedule-conflict.ts: lê o `details` cru do 409 (`details[i].conflict`, o item ou
// o objeto direto). Qualquer outra forma vira null e a tela usa a mensagem genérica
export function toPetScheduleConflict(rawDetails: unknown): PetScheduleConflict | null {
  if (Array.isArray(rawDetails)) {
    for (const item of rawDetails) {
      const conflict = parseItem(item);
      if (conflict) return conflict;
    }
    return null;
  }
  return parseItem(rawDetails);
}

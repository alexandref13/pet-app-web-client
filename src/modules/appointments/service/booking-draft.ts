import type { Pet } from '@/data/models/pet';
import type { BookingStep } from '@/navigation/paths';
import type { RequirementsSelection } from '@/navigation/requirements-return';
import { toBookingDraft, type BookingDraft, type ProfessionalChoice } from '@/store/use-booking-draft-store';

import type { AvailabilityDay } from '../data/models/availability';
import type { BookingService } from '../data/models/booking-service';
import type { Professional } from '../data/models/professional';

import { isPetSizeAccepted } from './booking-formatters';
import type { ProfessionalStep } from './professional-step';

// Primeiro passo que falta (1 = pet ou profissional, 2 = dia ou horário, 3 = tudo escolhido)
export function firstIncompleteStep(draft: BookingDraft | null): BookingStep {
  if (!draft?.petId || !draft.professional) return 1;
  if (!draft.date || !draft.slot) return 2;
  return 3;
}

// Seleção levada pelo checklist de pendências (WC-006): registro plano, só texto e null
export function toSelectionRecord(draft: BookingDraft | null): RequirementsSelection {
  if (draft === null) return {};
  const { professional, slot } = draft;
  return {
    storeId: draft.storeId,
    serviceId: draft.serviceId,
    petId: draft.petId,
    professionalKind: professional?.kind ?? null,
    professionalId: professional?.kind === 'chosen' ? professional.id : null,
    professionalName: professional?.kind === 'chosen' ? professional.name : null,
    date: draft.date,
    slotStartsAt: slot?.startsAt ?? null,
    slotEndsAt: slot?.endsAt ?? null,
    slotLocalTime: slot?.localTime ?? null,
    note: draft.note,
  };
}

// Volta da seleção: o mesmo formato do rascunho, validado (adulterado ou incompleto → null)
export function fromSelectionRecord(record: RequirementsSelection): BookingDraft | null {
  const kind = record.professionalKind;
  let professional: unknown = null;
  if (kind === 'none' || kind === 'any') professional = { kind };
  else if (kind === 'chosen') professional = { kind, id: record.professionalId, name: record.professionalName };
  else if (kind !== null && kind !== undefined) return null;
  const hasSlot = record.slotStartsAt !== null && record.slotStartsAt !== undefined;
  const slot = hasSlot
    ? { startsAt: record.slotStartsAt, endsAt: record.slotEndsAt, localTime: record.slotLocalTime }
    : null;
  return toBookingDraft({
    storeId: record.storeId,
    serviceId: record.serviceId,
    petId: record.petId ?? null,
    professional,
    date: record.date ?? null,
    slot,
    note: record.note ?? '',
  });
}

export type ReconcileInput = {
  draft: BookingDraft;
  service: BookingService;
  pets: readonly Pet[];
  professionalStep: ProfessionalStep;
  // Itens da lista com o modo ON (vazio com OFF ou falha)
  professionals: readonly Professional[];
  // Dias carregados já sem os conflitos do pet, cobrindo a data escolhida; null = ainda não dá para conferir
  days: readonly AvailabilityDay[] | null;
};

export type ReconcileResult = {
  draft: BookingDraft;
  // Alguma escolha guardada saiu (ou mudou à força): mostra "Algumas escolhas mudaram"
  dropped: boolean;
};

function sameProfessional(a: ProfessionalChoice | null, b: ProfessionalChoice | null): boolean {
  if (a === null || b === null) return a === b;
  if (a.kind !== b.kind) return false;
  return a.kind !== 'chosen' || (b.kind === 'chosen' && a.id === b.id);
}

function reconcileProfessional(
  stored: ProfessionalChoice | null,
  step: ProfessionalStep,
  professionals: readonly Professional[],
): ProfessionalChoice | null {
  // Passo pulado: a escolha é a do pulo (OFF/falha = none, ON com 1 = esse profissional)
  if (step.kind === 'skip') return step.professional;
  if (stored?.kind === 'any') return professionals.length >= 2 ? stored : null;
  if (stored?.kind === 'chosen') {
    const listed = professionals.find((professional) => professional.id === stored.id);
    // Nome atualizado pela lista
    return listed ? { kind: 'chosen', id: listed.id, name: listed.name } : null;
  }
  return null;
}

// Remonta o rascunho com o que ainda vale (recarga, link direto, volta do checklist, dados que mudaram). Puro:
// pet só listado e de porte aceito; profissional conforme o passo; dia só com horário livre depois do filtro do
// pet; horário só se o seu starts_at segue no dia. Trocar pet ou profissional apaga dia e horário.
export function reconcileDraft({ draft, service, pets, professionalStep, professionals, days }: ReconcileInput): ReconcileResult {
  let dropped = false;

  const pet = draft.petId === null ? null : pets.find((item) => item.id === draft.petId);
  const petId = pet && isPetSizeAccepted(pet, service.acceptedSizes) ? pet.id : null;
  if (draft.petId !== null && petId === null) dropped = true;

  const professional = reconcileProfessional(draft.professional, professionalStep, professionals);
  const isProfessionalSame = sameProfessional(draft.professional, professional);
  if (draft.professional !== null && !isProfessionalSame) dropped = true;

  let { date, slot } = draft;
  if (petId !== draft.petId || !isProfessionalSame) {
    date = null;
    slot = null;
  } else if (days !== null) {
    const day = date === null ? undefined : days.find((item) => item.date === date);
    if (!day || day.slots.length === 0) {
      date = null;
      slot = null;
    } else if (slot !== null) {
      const startsAt = slot.startsAt;
      slot = day.slots.find((item) => item.startsAt === startsAt) ?? null;
    }
  }
  if ((draft.date !== null && date === null) || (draft.slot !== null && slot === null)) dropped = true;

  return { draft: { ...draft, petId, professional, date, slot }, dropped };
}

// Igualdade de valor (evita gravar o mesmo rascunho de novo)
export function isSameDraft(a: BookingDraft | null, b: BookingDraft | null): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

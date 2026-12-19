import { create } from 'zustand';

import { isIsoDate } from '@/shared/utils/iso-date';
import { isUuid } from '@/shared/utils/uuid';

// Rascunho do agendamento (WC-005; WC-017 lê e completa): só ids e rótulos, por aba (sessionStorage), para a
// recarga e o Voltar/Avançar do navegador remontarem as escolhas. Tudo o que vem do armazenamento é validado e
// falha fechado (rascunho vazio). O fim da sessão apaga memória e armazenamento; o rascunho guarda o id do dono e
// outro usuário na mesma aba recomeça do zero.

// none: loja sem a escolha (ou lista indisponível) · any: "Sem preferência" · chosen: o profissional escolhido
export type ProfessionalChoice = { kind: 'none' } | { kind: 'any' } | { kind: 'chosen'; id: string; name: string };

// Horário como a disponibilidade devolveu (starts_at volta igual no POST); localTime "HH:mm" de São Paulo
export type BookingSlot = { startsAt: string; endsAt: string; localTime: string };

export type BookingDraft = {
  storeId: string;
  serviceId: string;
  petId: string | null;
  professional: ProfessionalChoice | null;
  date: string | null;
  slot: BookingSlot | null;
  note: string;
};

// Ponto a partir do qual as escolhas são apagadas (inclusive)
export type BookingDraftField = 'pet' | 'professional' | 'date' | 'slot';

export const BOOKING_DRAFT_STORAGE_KEY = 'petapp.booking-draft';
const STORAGE_VERSION = 1;
const INSTANT_MAX_LENGTH = 100;
const LABEL_MAX_LENGTH = 200;
// Teto do contrato do POST (customer_note ≤ 500) com folga: texto maior no armazenamento = adulterado
export const DRAFT_NOTE_MAX_LENGTH = 1000;
const LOCAL_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function isInstant(value: unknown): value is string {
  return typeof value === 'string' && value.length <= INSTANT_MAX_LENGTH && !Number.isNaN(Date.parse(value));
}

export function toProfessionalChoice(value: unknown): ProfessionalChoice | null {
  const record = asRecord(value);
  if (record?.kind === 'none' || record?.kind === 'any') return { kind: record.kind };
  if (record?.kind !== 'chosen') return null;
  const { id, name } = record;
  if (!isUuid(id) || typeof name !== 'string' || name.trim() === '' || name.length > LABEL_MAX_LENGTH) return null;
  return { kind: 'chosen', id, name };
}

export function toBookingSlot(value: unknown): BookingSlot | null {
  const record = asRecord(value);
  if (record === null) return null;
  const { startsAt, endsAt, localTime } = record;
  if (!isInstant(startsAt) || !isInstant(endsAt)) return null;
  if (typeof localTime !== 'string' || !LOCAL_TIME_PATTERN.test(localTime)) return null;
  return { startsAt, endsAt, localTime };
}

// Rascunho inteiro validado; qualquer campo fora do formato → null (nada é adivinhado)
export function toBookingDraft(value: unknown): BookingDraft | null {
  const record = asRecord(value);
  if (record === null) return null;
  const { storeId, serviceId, petId, professional, date, slot, note } = record;
  if (!isUuid(storeId) || !isUuid(serviceId)) return null;
  if (petId !== null && !isUuid(petId)) return null;
  if (date !== null && (typeof date !== 'string' || !isIsoDate(date))) return null;
  if (typeof note !== 'string' || note.length > DRAFT_NOTE_MAX_LENGTH) return null;
  const professionalChoice = professional === null ? null : toProfessionalChoice(professional);
  const bookingSlot = slot === null ? null : toBookingSlot(slot);
  if ((professional !== null && professionalChoice === null) || (slot !== null && bookingSlot === null)) return null;
  return { storeId, serviceId, petId, professional: professionalChoice, date, slot: bookingSlot, note };
}

type StoredDraft = { draft: BookingDraft | null; ownerId: string | null };

const EMPTY_STORED: StoredDraft = { draft: null, ownerId: null };

function readStoredDraft(): StoredDraft {
  try {
    const raw = window.sessionStorage.getItem(BOOKING_DRAFT_STORAGE_KEY);
    if (raw === null) return EMPTY_STORED;
    const record = asRecord(JSON.parse(raw));
    const draft = record?.v === STORAGE_VERSION ? toBookingDraft(record.draft) : null;
    // Rascunho sem dono legível não é remontado: poderia ser de outro usuário
    if (draft === null || typeof record?.ownerId !== 'string' || record.ownerId === '') return EMPTY_STORED;
    return { draft, ownerId: record.ownerId };
  } catch {
    // JSON quebrado ou armazenamento bloqueado: começa vazio
    return EMPTY_STORED;
  }
}

function writeStoredDraft({ draft, ownerId }: StoredDraft): void {
  try {
    if (draft === null || ownerId === null) window.sessionStorage.removeItem(BOOKING_DRAFT_STORAGE_KEY);
    else window.sessionStorage.setItem(BOOKING_DRAFT_STORAGE_KEY, JSON.stringify({ v: STORAGE_VERSION, ownerId, draft }));
  } catch {
    // Cota cheia ou modo privado: o rascunho segue só em memória
  }
}

function emptyDraft(storeId: string, serviceId: string): BookingDraft {
  return { storeId, serviceId, petId: null, professional: null, date: null, slot: null, note: '' };
}

function isSameChoice(a: ProfessionalChoice | null, b: ProfessionalChoice): boolean {
  if (a === null || a.kind !== b.kind) return false;
  return a.kind !== 'chosen' || (b.kind === 'chosen' && a.id === b.id && a.name === b.name);
}

const FIELD_ORDER: readonly BookingDraftField[] = ['pet', 'professional', 'date', 'slot'];

// Apaga a escolha `field` e as que dependem dela (a observação fica)
export function clearDraftFrom(draft: BookingDraft, field: BookingDraftField): BookingDraft {
  const from = FIELD_ORDER.indexOf(field);
  const clears = (name: BookingDraftField) => FIELD_ORDER.indexOf(name) >= from;
  return {
    ...draft,
    petId: clears('pet') ? null : draft.petId,
    professional: clears('professional') ? null : draft.professional,
    date: clears('date') ? null : draft.date,
    slot: clears('slot') ? null : draft.slot,
  };
}

type BookingDraftState = {
  draft: BookingDraft | null;
  // Usuário dono do rascunho (id do /me); null até o /me chegar
  ownerId: string | null;
  // /me carregado: outro usuário apaga as escolhas do anterior (mantém só loja e serviço, para o fluxo aberto seguir)
  claimOwner: (userId: string) => void;
  // Abre o rascunho do serviço; outro serviço (ou loja) recomeça do zero
  start: (storeId: string, serviceId: string) => void;
  // Trocar o pet ou o profissional apaga data e horário; escolher o mesmo de novo não muda nada
  selectPet: (petId: string) => void;
  selectProfessional: (choice: ProfessionalChoice) => void;
  // Trocar o dia apaga o horário
  selectDate: (date: string) => void;
  selectSlot: (slot: BookingSlot) => void;
  setNote: (note: string) => void;
  clearFrom: (field: BookingDraftField) => void;
  // Troca o rascunho inteiro (seleção devolvida pelo checklist, rascunho remontado)
  hydrate: (draft: BookingDraft) => void;
  reset: () => void;
};

export const useBookingDraftStore = create<BookingDraftState>()((set, get) => {
  const commit = (draft: BookingDraft | null, ownerId: string | null = get().ownerId) => {
    writeStoredDraft({ draft, ownerId });
    set({ draft, ownerId });
  };
  const update = (change: (draft: BookingDraft) => BookingDraft | null) => {
    const current = get().draft;
    if (current === null) return;
    const next = change(current);
    if (next !== null && next !== current) commit(next);
  };

  return {
    ...readStoredDraft(),
    claimOwner: (userId) => {
      const { draft, ownerId } = get();
      if (ownerId === userId) return;
      const isOtherUser = ownerId !== null && draft !== null;
      commit(isOtherUser ? emptyDraft(draft.storeId, draft.serviceId) : draft, userId);
    },
    start: (storeId, serviceId) => {
      const current = get().draft;
      if (current?.storeId === storeId && current.serviceId === serviceId) return;
      commit(emptyDraft(storeId, serviceId));
    },
    selectPet: (petId) =>
      update((draft) => (draft.petId === petId ? null : { ...clearDraftFrom(draft, 'date'), petId })),
    selectProfessional: (choice) =>
      update((draft) =>
        isSameChoice(draft.professional, choice) ? null : { ...clearDraftFrom(draft, 'date'), professional: choice },
      ),
    selectDate: (date) => update((draft) => (draft.date === date ? null : { ...draft, date, slot: null })),
    selectSlot: (slot) =>
      update((draft) => (draft.slot?.startsAt === slot.startsAt && draft.slot.endsAt === slot.endsAt ? null : { ...draft, slot })),
    setNote: (note) => update((draft) => (draft.note === note ? null : { ...draft, note })),
    clearFrom: (field) => update((draft) => clearDraftFrom(draft, field)),
    hydrate: (draft) => commit(draft),
    reset: () => commit(null, null),
  };
});

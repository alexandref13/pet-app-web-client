import type { AvailabilityDay } from '@/modules/appointments/data/models/availability';
import type { BookingService } from '@/modules/appointments/data/models/booking-service';
import {
  firstIncompleteStep,
  fromSelectionRecord,
  reconcileDraft,
  toSelectionRecord,
  type ReconcileInput,
} from '@/modules/appointments/service/booking-draft';
import { toRequirementsSelection } from '@/navigation/requirements-return';
import type { BookingDraft } from '@/store/use-booking-draft-store';
import { OTHER_PET_ID, otherPet, pet, PET_ID } from '@/test/support/pets';

const STORE_ID = '5e110000-0000-4000-8000-000000000001';
const SERVICE_ID = 'c4a10000-0000-4000-8000-000000000001';
const CARLA_ID = '9f0f0000-0000-4000-8000-000000000001';
const RODRIGO_ID = '9f0f0000-0000-4000-8000-000000000002';

const service: BookingService = {
  id: SERVICE_ID,
  storeId: STORE_ID,
  storeName: 'Loja Demo Pet App',
  type: 'BATH',
  name: 'Banho',
  priceCents: 5490,
  durationMinutes: 45,
  acceptedSizes: ['SMALL', 'MID', 'BIG'],
};

const slot = { startsAt: '2026-12-05T13:30:00Z', endsAt: '2026-12-05T14:15:00Z', localTime: '10:30' };
const days: AvailabilityDay[] = [
  { date: '2026-12-04', slots: [] },
  { date: '2026-12-05', slots: [{ ...slot }] },
];

const fullDraft: BookingDraft = {
  storeId: STORE_ID,
  serviceId: SERVICE_ID,
  petId: PET_ID,
  professional: { kind: 'chosen', id: CARLA_ID, name: 'Carla' },
  date: '2026-12-05',
  slot,
  note: 'Cuidado com as orelhas',
};

const professionals = [
  { id: CARLA_ID, name: 'Carla', imageUrl: null },
  { id: RODRIGO_ID, name: 'Rodrigo', imageUrl: null },
];

function input(patch: Partial<ReconcileInput> = {}): ReconcileInput {
  return {
    draft: fullDraft,
    service,
    pets: [pet, otherPet],
    professionalStep: { kind: 'choose' },
    professionals,
    days,
    ...patch,
  };
}

describe('booking-draft', () => {
  it('rascunho ainda valido fica igual, sem aviso', () => {
    expect(reconcileDraft(input())).toEqual({ draft: fullDraft, dropped: false });
  });

  it.each<[string, Partial<ReconcileInput>, Partial<BookingDraft>]>([
    ['pet que sumiu', { pets: [otherPet] }, { petId: null, date: null, slot: null }],
    ['porte que deixou de ser aceito', { service: { ...service, acceptedSizes: ['SMALL'] } }, { petId: null, date: null, slot: null }],
    ['profissional fora da lista', { professionals: [professionals[1]] }, { professional: null, date: null, slot: null }],
    ['"Sem preferencia" com menos de 2', { draft: { ...fullDraft, professional: { kind: 'any' } }, professionals: [professionals[0]] }, { professional: null, date: null, slot: null }],
    ['loja que desligou a escolha (OFF)', { professionalStep: { kind: 'skip', professional: { kind: 'none' } } }, { professional: { kind: 'none' }, date: null, slot: null }],
    ['dia sem horario depois do filtro', { days: [{ date: '2026-12-05', slots: [] }] }, { date: null, slot: null }],
    ['dia fora dos carregados', { days: [days[0]] }, { date: null, slot: null }],
    ['horario que sumiu do dia', { days: [{ date: '2026-12-05', slots: [{ ...slot, startsAt: '2026-12-05T14:00:00Z' }] }] }, { slot: null }],
  ])('%s sai e marca o aviso', (_label, patch, expected) => {
    const result = reconcileDraft(input(patch));

    expect(result.draft).toEqual({ ...fullDraft, ...(patch.draft ?? {}), ...expected });
    expect(result.dropped).toBe(true);
  });

  it('sem dias (disponibilidade ainda nao conferida) mantem dia e horario', () => {
    expect(reconcileDraft(input({ days: null }))).toEqual({ draft: fullDraft, dropped: false });
  });

  it('passo pulado em rascunho vazio escolhe sozinho, sem aviso; nome do profissional atualizado', () => {
    const empty: BookingDraft = { ...fullDraft, petId: null, professional: null, date: null, slot: null };
    const skip = reconcileDraft(
      input({ draft: empty, professionalStep: { kind: 'skip', professional: { kind: 'chosen', id: CARLA_ID, name: 'Carla' } } }),
    );
    const renamed = reconcileDraft(input({ professionals: [{ id: CARLA_ID, name: 'Carla Souza', imageUrl: null }] }));

    expect(skip).toEqual({ draft: { ...empty, professional: { kind: 'chosen', id: CARLA_ID, name: 'Carla' } }, dropped: false });
    expect(renamed.draft.professional).toEqual({ kind: 'chosen', id: CARLA_ID, name: 'Carla Souza' });
    expect(renamed.draft.slot).toEqual(slot);
    expect(renamed.dropped).toBe(false);
  });

  it('firstIncompleteStep', () => {
    expect(firstIncompleteStep(null)).toBe(1);
    expect(firstIncompleteStep({ ...fullDraft, petId: null })).toBe(1);
    expect(firstIncompleteStep({ ...fullDraft, professional: null })).toBe(1);
    expect(firstIncompleteStep({ ...fullDraft, slot: null })).toBe(2);
    expect(firstIncompleteStep(fullDraft)).toBe(3);
  });

  it('registro da selecao: ida e volta pelo formato do checklist (WC-006)', () => {
    const record = toRequirementsSelection(JSON.parse(JSON.stringify(toSelectionRecord(fullDraft))));

    expect(record).not.toBeNull();
    expect(fromSelectionRecord(record ?? {})).toEqual(fullDraft);
    expect(fromSelectionRecord(toSelectionRecord({ ...fullDraft, professional: { kind: 'any' }, slot: null, date: null }))).toEqual({
      ...fullDraft,
      professional: { kind: 'any' },
      slot: null,
      date: null,
    });
    expect(toSelectionRecord(null)).toEqual({});
  });

  it.each([
    ['tipo de profissional desconhecido', { professionalKind: 'boss' }],
    ['escolhido sem id', { professionalId: null }],
    ['data invalida', { date: '2026-02-30' }],
    ['horario sem fim', { slotEndsAt: null }],
    ['hora local fora do formato', { slotLocalTime: '25:00' }],
    ['sem servico', { serviceId: null }],
  ])('registro adulterado (%s) → null', (_label, patch) => {
    expect(fromSelectionRecord({ ...toSelectionRecord(fullDraft), ...patch })).toBeNull();
  });

  it('pet do outro porte mantido quando aceito', () => {
    const result = reconcileDraft(input({ draft: { ...fullDraft, petId: OTHER_PET_ID } }));
    expect(result.draft.petId).toBe(OTHER_PET_ID);
  });
});

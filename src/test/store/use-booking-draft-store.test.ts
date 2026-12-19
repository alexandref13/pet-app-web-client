import {
  BOOKING_DRAFT_STORAGE_KEY,
  toBookingDraft,
  useBookingDraftStore,
  type BookingDraft,
} from '@/store/use-booking-draft-store';

const STORE_ID = '5e110000-0000-4000-8000-000000000001';
const SERVICE_ID = 'c4a10000-0000-4000-8000-000000000001';
const OTHER_SERVICE_ID = 'c4a20000-0000-4000-8000-000000000002';
const PET_ID = '3f2b8c1e-7d4a-4b9e-9c51-0a6d2e8f4b17';
const OTHER_PET_ID = '9a1c4e7b-2f3d-4c8a-b6e5-1d0f9e8a7c63';
const slot = { startsAt: '2026-12-05T13:30:00Z', endsAt: '2026-12-05T14:15:00Z', localTime: '10:30' };
const carla = { kind: 'chosen', id: '9f0f0000-0000-4000-8000-000000000001', name: 'Carla' } as const;

const full: BookingDraft = {
  storeId: STORE_ID,
  serviceId: SERVICE_ID,
  petId: PET_ID,
  professional: carla,
  date: '2026-12-05',
  slot,
  note: 'Cuidado com as orelhas',
};

const OWNER_ID = 'user-1';
const store = () => useBookingDraftStore.getState();
const stored = () => JSON.parse(window.sessionStorage.getItem(BOOKING_DRAFT_STORAGE_KEY) ?? 'null') as unknown;

// Lê o módulo de novo (o rascunho guardado é lido na criação da store)
async function reloadStore() {
  vi.resetModules();
  const module = await import('@/store/use-booking-draft-store');
  return module.useBookingDraftStore.getState().draft;
}

describe('useBookingDraftStore', () => {
  beforeEach(() => {
    store().reset();
    store().claimOwner(OWNER_ID);
  });

  it('start abre o rascunho; outro servico recomeca do zero; o mesmo servico mantem', () => {
    store().start(STORE_ID, SERVICE_ID);
    store().hydrate(full);
    store().start(STORE_ID, SERVICE_ID);

    expect(store().draft).toEqual(full);

    store().start(STORE_ID, OTHER_SERVICE_ID);

    expect(store().draft).toEqual({ ...full, serviceId: OTHER_SERVICE_ID, petId: null, professional: null, date: null, slot: null, note: '' });
  });

  it('trocar pet ou profissional apaga dia e horario; o mesmo de novo nao muda nada', () => {
    store().hydrate(full);
    store().selectPet(PET_ID);
    store().selectProfessional(carla);

    expect(store().draft).toEqual(full);

    store().selectProfessional({ kind: 'any' });
    expect(store().draft).toEqual({ ...full, professional: { kind: 'any' }, date: null, slot: null });

    store().hydrate(full);
    store().selectPet(OTHER_PET_ID);
    expect(store().draft).toEqual({ ...full, petId: OTHER_PET_ID, date: null, slot: null });
  });

  it('trocar o dia apaga o horario; clearFrom apaga dali em diante e mantem a observacao', () => {
    store().hydrate(full);
    store().selectDate('2026-12-06');
    expect(store().draft).toEqual({ ...full, date: '2026-12-06', slot: null });

    store().hydrate(full);
    store().clearFrom('professional');
    expect(store().draft).toEqual({ ...full, professional: null, date: null, slot: null });

    store().hydrate(full);
    store().clearFrom('slot');
    store().setNote('Outra');
    expect(store().draft).toEqual({ ...full, slot: null, note: 'Outra' });
  });

  it('acoes sem rascunho nao criam um', () => {
    store().selectPet(PET_ID);
    store().selectSlot(slot);

    expect(store().draft).toBeNull();
  });

  it('grava no sessionStorage (v1) e a recarga remonta o rascunho', async () => {
    store().hydrate(full);

    expect(stored()).toEqual({ v: 1, ownerId: OWNER_ID, draft: full });
    await expect(reloadStore()).resolves.toEqual(full);
  });

  it.each([
    ['JSON quebrado', '{'],
    ['outra versao', JSON.stringify({ v: 2, ownerId: OWNER_ID, draft: full })],
    ['sem dono', JSON.stringify({ v: 1, draft: full })],
    ['profissional adulterado', JSON.stringify({ v: 1, ownerId: OWNER_ID, draft: { ...full, professional: { kind: 'chosen', id: '' } } })],
    ['profissional com id fora do formato', JSON.stringify({ v: 1, ownerId: OWNER_ID, draft: { ...full, professional: { ...carla, id: '../me' } } })],
    ['loja com id fora do formato', JSON.stringify({ v: 1, ownerId: OWNER_ID, draft: { ...full, storeId: 'loja-1' } })],
    ['pet com id fora do formato', JSON.stringify({ v: 1, ownerId: OWNER_ID, draft: { ...full, petId: '1' } })],
    ['horario sem fim', JSON.stringify({ v: 1, ownerId: OWNER_ID, draft: { ...full, slot: { ...slot, endsAt: 'x' } } })],
    ['data invalida', JSON.stringify({ v: 1, ownerId: OWNER_ID, draft: { ...full, date: '2026-13-01' } })],
    ['observacao gigante', JSON.stringify({ v: 1, ownerId: OWNER_ID, draft: { ...full, note: 'x'.repeat(1001) } })],
  ])('armazenamento ruim (%s) → vazio', async (_label, raw) => {
    window.sessionStorage.setItem(BOOKING_DRAFT_STORAGE_KEY, raw);

    await expect(reloadStore()).resolves.toBeNull();
  });

  it('claimOwner: o mesmo dono nao muda nada; outro usuario recomeca o rascunho (fica so loja e servico)', () => {
    store().hydrate(full);
    store().claimOwner(OWNER_ID);
    expect(store().draft).toEqual(full);

    store().claimOwner('user-2');

    expect(store().draft).toEqual({ ...full, petId: null, professional: null, date: null, slot: null, note: '' });
    expect(stored()).toMatchObject({ ownerId: 'user-2' });
  });

  it('sem dono conhecido o rascunho fica so em memoria; o primeiro /me o grava', () => {
    store().reset();
    store().hydrate(full);
    expect(window.sessionStorage.getItem(BOOKING_DRAFT_STORAGE_KEY)).toBeNull();

    store().claimOwner(OWNER_ID);

    expect(store().draft).toEqual(full);
    expect(stored()).toEqual({ v: 1, ownerId: OWNER_ID, draft: full });
  });

  it('reset apaga memoria, dono e armazenamento', () => {
    store().hydrate(full);
    store().reset();

    expect(store().draft).toBeNull();
    expect(store().ownerId).toBeNull();
    expect(window.sessionStorage.getItem(BOOKING_DRAFT_STORAGE_KEY)).toBeNull();
  });

  it('toBookingDraft aceita o rascunho minimo e recusa id vazio', () => {
    const minimal = { ...full, petId: null, professional: null, date: null, slot: null, note: '' };

    expect(toBookingDraft(minimal)).toEqual(minimal);
    expect(toBookingDraft({ ...minimal, storeId: '' })).toBeNull();
    expect(toBookingDraft({ ...minimal, serviceId: 'servico' })).toBeNull();
    expect(toBookingDraft({ ...minimal, professional: { kind: 'none' } })).toEqual({ ...minimal, professional: { kind: 'none' } });
  });
});

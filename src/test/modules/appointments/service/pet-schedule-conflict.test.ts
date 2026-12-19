import { toPetScheduleConflict } from '@/modules/appointments/service/pet-schedule-conflict';

const conflict = {
  appointment_id: '1a2b3c4d-0000-4000-8000-000000000001',
  store: { id: '5e110000-0000-4000-8000-000000000002', name: 'Pet Shop Amigo Fiel' },
  starts_at: '2026-12-05T13:00:00Z',
  ends_at: '2026-12-05T14:00:00Z',
};
const parsed = {
  appointmentId: '1a2b3c4d-0000-4000-8000-000000000001',
  storeName: 'Pet Shop Amigo Fiel',
  startsAt: '2026-12-05T13:00:00Z',
  endsAt: '2026-12-05T14:00:00Z',
};

describe('toPetScheduleConflict', () => {
  it('forma do contrato: details[0].conflict', () => {
    expect(toPetScheduleConflict([{ field: 'starts_at', message: 'Ocupado.', conflict }])).toEqual(parsed);
  });

  it('item sem o conflict (o proprio item) e objeto direto', () => {
    expect(toPetScheduleConflict([{ field: 'starts_at', message: 'x' }, conflict])).toEqual(parsed);
    expect(toPetScheduleConflict(conflict)).toEqual(parsed);
  });

  it.each([
    ['ausente', undefined],
    ['lista vazia', []],
    ['texto', 'conflito'],
    ['sem id', [{ conflict: { ...conflict, appointment_id: '' } }]],
    ['loja sem nome', [{ conflict: { ...conflict, store: { id: 'x' } } }]],
    ['instante ilegivel', [{ conflict: { ...conflict, ends_at: 'depois' } }]],
  ])('%s → null', (_label, value) => {
    expect(toPetScheduleConflict(value)).toBeNull();
  });
});

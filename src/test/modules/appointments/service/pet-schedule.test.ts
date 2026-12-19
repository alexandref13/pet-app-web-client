import type { PetAppointment } from '@/modules/appointments/data/models/pet-appointment';
import {
  hidePetConflicts,
  hidePetConflictsInDays,
  overlapsHalfOpen,
  petBusyIntervals,
} from '@/modules/appointments/service/pet-schedule';

const PET_ID = '3f2b8c1e-7d4a-4b9e-9c51-0a6d2e8f4b17';
const OTHER_PET_ID = '9a1c4e7b-2f3d-4c8a-b6e5-1d0f9e8a7c63';

function appointment(patch: Partial<PetAppointment>): PetAppointment {
  return {
    id: 'a1b20000-0000-4000-8000-000000000001',
    status: 'SCHEDULED',
    startsAt: '2026-12-05T13:00:00Z',
    endsAt: '2026-12-05T14:00:00Z',
    petId: PET_ID,
    ...patch,
  };
}

const slot = (startsAt: string, endsAt: string) => ({ startsAt, endsAt, localTime: '00:00' });

describe('pet-schedule', () => {
  it.each([
    ['sobreposto no inicio', '2026-12-05T12:30:00Z', '2026-12-05T13:30:00Z', true],
    ['dentro', '2026-12-05T13:15:00Z', '2026-12-05T13:45:00Z', true],
    ['encostado antes (termina no inicio)', '2026-12-05T12:00:00Z', '2026-12-05T13:00:00Z', false],
    ['encostado depois (comeca no fim)', '2026-12-05T14:00:00Z', '2026-12-05T15:00:00Z', false],
    ['instante ilegivel nunca esconde', 'xx', '2026-12-05T15:00:00Z', false],
  ])('%s → %s', (_label, startsAt, endsAt, expected) => {
    expect(overlapsHalfOpen({ startsAt, endsAt }, appointment({}))).toBe(expected);
  });

  it('so agendamentos SCHEDULED deste pet ocupam', () => {
    const busy = petBusyIntervals(
      [
        appointment({}),
        appointment({ status: 'CANCELLED', startsAt: '2026-12-06T13:00:00Z', endsAt: '2026-12-06T14:00:00Z' }),
        appointment({ status: 'COMPLETED', startsAt: '2026-12-07T13:00:00Z', endsAt: '2026-12-07T14:00:00Z' }),
        appointment({ petId: OTHER_PET_ID, startsAt: '2026-12-08T13:00:00Z', endsAt: '2026-12-08T14:00:00Z' }),
      ],
      PET_ID,
    );

    expect(busy).toEqual([{ startsAt: '2026-12-05T13:00:00Z', endsAt: '2026-12-05T14:00:00Z' }]);
  });

  it('esconde os horarios sobrepostos e mantem a referencia sem conflito', () => {
    const slots = [
      slot('2026-12-05T12:00:00Z', '2026-12-05T13:00:00Z'),
      slot('2026-12-05T12:30:00Z', '2026-12-05T13:30:00Z'),
      slot('2026-12-05T14:00:00Z', '2026-12-05T15:00:00Z'),
    ];
    const busy = petBusyIntervals([appointment({})], PET_ID);

    expect(hidePetConflicts(slots, busy)).toEqual([slots[0], slots[2]]);
    expect(hidePetConflicts(slots, [])).toBe(slots);
  });

  it('por dia: o dia fica com slots vazios e os dias sem mudanca mantem a referencia', () => {
    const days = [
      { date: '2026-12-05', slots: [slot('2026-12-05T13:00:00Z', '2026-12-05T13:45:00Z')] },
      { date: '2026-12-06', slots: [slot('2026-12-06T13:00:00Z', '2026-12-06T13:45:00Z')] },
    ];
    const result = hidePetConflictsInDays(days, petBusyIntervals([appointment({})], PET_ID));

    expect(result[0]).toEqual({ date: '2026-12-05', slots: [] });
    expect(result[1]).toBe(days[1]);
  });
});

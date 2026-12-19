import { isCancellable } from '@/modules/appointments/service/appointment-rules';

const STARTS_AT = '2026-12-05T13:30:00Z';
const START_MS = Date.parse(STARTS_AT);

describe('isCancellable', () => {
  it.each([
    ['antes do inicio', START_MS - 1, true],
    ['no instante do inicio', START_MS, false],
    ['depois do inicio', START_MS + 1, false],
  ])('SCHEDULED %s → %s', (_label, now, expected) => {
    expect(isCancellable({ status: 'SCHEDULED', startsAt: STARTS_AT }, now)).toBe(expected);
  });

  it.each(['COMPLETED', 'CANCELLED', 'UNKNOWN'] as const)('%s nunca, mesmo no futuro', (status) => {
    expect(isCancellable({ status, startsAt: STARTS_AT }, START_MS - 60_000)).toBe(false);
  });
});

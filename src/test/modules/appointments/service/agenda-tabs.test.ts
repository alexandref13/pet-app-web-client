import { appointmentTab, parseAgendaTab } from '@/modules/appointments/service/agenda-tabs';

const parse = (search: string) => parseAgendaTab(new URLSearchParams(search));

describe('parseAgendaTab', () => {
  it.each([
    ['', 'upcoming', ''],
    ['?aba=anteriores', 'past', '?aba=anteriores'],
    ['?aba=ANTERIORES', 'upcoming', ''],
    ['?aba=proximos', 'upcoming', ''],
    ['?aba=', 'upcoming', ''],
    ['?aba=anteriores&x=1', 'past', '?aba=anteriores'],
    ['?x=1', 'upcoming', ''],
  ])('%s → %s (canonica "%s")', (search, scope, canonicalSearch) => {
    expect(parse(search)).toEqual({ scope, canonicalSearch });
  });
});

describe('appointmentTab', () => {
  const startsAt = '2026-12-05T13:30:00Z';
  const before = Date.parse(startsAt) - 1;

  it('SCHEDULED futuro fica em Proximos; o resto em Anteriores', () => {
    expect(appointmentTab({ status: 'SCHEDULED', startsAt }, before)).toBe('upcoming');
    expect(appointmentTab({ status: 'SCHEDULED', startsAt }, Date.parse(startsAt))).toBe('past');
    expect(appointmentTab({ status: 'CANCELLED', startsAt }, before)).toBe('past');
    expect(appointmentTab({ status: 'COMPLETED', startsAt }, before)).toBe('past');
    expect(appointmentTab({ status: 'UNKNOWN', startsAt }, before)).toBe('past');
  });
});

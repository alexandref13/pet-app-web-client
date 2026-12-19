import { nameInitials } from '@/shared/utils/initials';
import { localIsoToday } from '@/shared/utils/iso-date';

describe('nameInitials', () => {
  it.each([
    ['Ana Souza', 'AS'],
    ['  mel maria clara ', 'MM'],
    ['Thor', 'T'],
    ['   ', '?'],
  ])('%s → %s', (name, initials) => {
    expect(nameInitials(name)).toBe(initials);
  });
});

describe('localIsoToday', () => {
  it('data local com zeros a esquerda', () => {
    expect(localIsoToday(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});

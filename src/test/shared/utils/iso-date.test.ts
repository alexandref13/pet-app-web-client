import { addDaysToIsoDate, compareIsoDates, formatLongDate, formatShortDate, isIsoDate } from '@/shared/utils/iso-date';

describe('iso-date', () => {
  it.each([
    ['2026-12-01', true],
    ['2028-02-29', true],
    ['2026-02-30', false],
    ['2026-02-29', false],
    ['01/12/2026', false],
    ['2026-1-1', false],
    ['', false],
  ])('isIsoDate(%s) deve ser %s', (value, expected) => {
    expect(isIsoDate(value)).toBe(expected);
  });

  it('addDaysToIsoDate deve virar mes, ano e ano bissexto', () => {
    expect(addDaysToIsoDate('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDaysToIsoDate('2027-01-01', -1)).toBe('2026-12-31');
    expect(addDaysToIsoDate('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDaysToIsoDate('2026-02-28', 1)).toBe('2026-03-01');
    expect(addDaysToIsoDate('2026-12-01', 91)).toBe('2027-03-02');
  });

  it('addDaysToIsoDate deve devolver a entrada quando a data e invalida', () => {
    expect(addDaysToIsoDate('x', 1)).toBe('x');
  });

  it('compareIsoDates deve ordenar', () => {
    expect(compareIsoDates('2026-12-01', '2026-12-02')).toBeLessThan(0);
    expect(compareIsoDates('2026-12-02', '2026-12-01')).toBeGreaterThan(0);
    expect(compareIsoDates('2026-12-01', '2026-12-01')).toBe(0);
  });

  it('formatLongDate deve escrever o dia por extenso em portugues', () => {
    expect(formatLongDate('2026-12-01')).toBe('terça-feira, 1 de dezembro de 2026');
    expect(formatLongDate('2026-12-02')).toBe('quarta-feira, 2 de dezembro de 2026');
  });

  it('formatShortDate deve formatar dd/mm/aaaa', () => {
    expect(formatShortDate('2026-12-01')).toBe('01/12/2026');
  });
});

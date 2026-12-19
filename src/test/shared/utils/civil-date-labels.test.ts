import {
  formatDayMonthPadded,
  formatShortDate,
  formatWeekdayDayMonthYear,
  formatWeekdayDayMonthYearCapitalized,
} from '@/shared/utils/civil-date-labels';

describe('civil-date-labels', () => {
  it('formatos da Agenda', () => {
    expect(formatDayMonthPadded('2026-12-05')).toBe('05/12');
    expect(formatWeekdayDayMonthYear('2026-12-05')).toBe('sábado, 5 de dezembro de 2026');
    expect(formatWeekdayDayMonthYearCapitalized('2026-01-01')).toBe('Quinta-feira, 1 de janeiro de 2026');
    expect(formatShortDate('2026-12-05')).toBe('Sáb, 5 dez');
  });

  it('entrada fora do formato volta como veio', () => {
    expect(formatDayMonthPadded('05/12')).toBe('05/12');
    expect(formatWeekdayDayMonthYear('ontem')).toBe('ontem');
  });
});

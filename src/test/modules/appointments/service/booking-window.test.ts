import {
  AVAILABILITY_MAX_PAGES,
  availabilityRange,
  lastBookableDate,
  mergeDays,
  nextAvailabilityFrom,
} from '@/modules/appointments/service/booking-window';

const FROM = '2026-12-01';

describe('booking-window', () => {
  it('janela de 60 dias: ultimo dia = from + 59', () => {
    expect(lastBookableDate(FROM)).toBe('2027-01-29');
  });

  it('paginas de 15 dias, a ultima cortada no fim da janela (4 paginas no maximo)', () => {
    const ranges = [];
    let pageFrom: string | undefined = FROM;
    while (pageFrom) {
      ranges.push(availabilityRange(pageFrom, FROM));
      pageFrom = nextAvailabilityFrom(pageFrom, FROM);
    }

    expect(ranges).toEqual([
      { from: '2026-12-01', to: '2026-12-15' },
      { from: '2026-12-16', to: '2026-12-30' },
      { from: '2026-12-31', to: '2027-01-14' },
      { from: '2027-01-15', to: '2027-01-29' },
    ]);
    expect(ranges).toHaveLength(AVAILABILITY_MAX_PAGES);
  });

  it('mergeDays junta as paginas em ordem sem repetir a data', () => {
    const merged = mergeDays([
      { days: [{ date: '2026-12-01' }, { date: '2026-12-02' }] },
      { days: [{ date: '2026-12-02' }, { date: '2026-12-03' }] },
    ]);

    expect(merged.map((day) => day.date)).toEqual(['2026-12-01', '2026-12-02', '2026-12-03']);
  });
});

import { isWeekday, sortWeekdays, WEEKDAYS } from '@/data/models/weekday';

describe('weekday', () => {
  it('deve listar os sete dias de segunda a domingo', () => {
    expect(WEEKDAYS).toEqual(['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY']);
  });

  it.each(['MONDAY', 'SUNDAY'])('isWeekday deve aceitar %s', (value) => {
    expect(isWeekday(value)).toBe(true);
  });

  it.each(['monday', 'FUNDAY', '', null, undefined, 1, ['MONDAY']])('isWeekday deve recusar %j', (value) => {
    expect(isWeekday(value)).toBe(false);
  });

  it('sortWeekdays deve ordenar de segunda a domingo e remover repetidos', () => {
    expect(sortWeekdays(['SUNDAY', 'FRIDAY', 'MONDAY', 'FRIDAY'])).toEqual(['MONDAY', 'FRIDAY', 'SUNDAY']);
    expect(sortWeekdays([])).toEqual([]);
  });

  it('sortWeekdays nao deve alterar a lista recebida', () => {
    const days = ['SUNDAY', 'MONDAY'] as const;
    sortWeekdays(days);
    expect(days).toEqual(['SUNDAY', 'MONDAY']);
  });
});

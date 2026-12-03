import {
  formatWeekdaysShort,
  formatWeekdaysSpoken,
  WEEKDAY_LABELS,
  WEEKDAY_NAMES,
  WEEKDAY_SHORT_LABELS,
} from '@/shared/utils/weekdays';

describe('weekdays', () => {
  it('deve ter rotulos curtos e nomes para os sete dias', () => {
    expect(Object.values(WEEKDAY_SHORT_LABELS)).toEqual(['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']);
    expect(Object.values(WEEKDAY_NAMES)).toEqual(['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo']);
  });

  it('formatWeekdaysShort deve ordenar de segunda a domingo', () => {
    expect(formatWeekdaysShort(['FRIDAY', 'MONDAY', 'WEDNESDAY'])).toBe('Seg, Qua, Sex');
    expect(formatWeekdaysShort(['SATURDAY'])).toBe('Sáb');
    expect(formatWeekdaysShort(['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'])).toBe(
      'Seg, Ter, Qua, Qui, Sex, Sáb, Dom',
    );
  });

  it('formatWeekdaysSpoken deve usar nomes completos com " e " antes do ultimo', () => {
    expect(formatWeekdaysSpoken(['SATURDAY'])).toBe('Sábado');
    expect(formatWeekdaysSpoken(['FRIDAY', 'MONDAY'])).toBe('Segunda e sexta');
    expect(formatWeekdaysSpoken(['FRIDAY', 'MONDAY', 'WEDNESDAY'])).toBe('Segunda, quarta e sexta');
    expect(formatWeekdaysSpoken(['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'])).toBe(
      'Segunda, terça, quarta, quinta, sexta, sábado e domingo',
    );
  });

  it('WEEKDAY_LABELS deve ter os nomes capitalizados de segunda a domingo', () => {
    expect(Object.values(WEEKDAY_LABELS)).toEqual(['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo']);
  });
});

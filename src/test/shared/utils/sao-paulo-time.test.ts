import {
  saoPauloLocalToInstant,
  saoPauloOffsetMinutes,
  saoPauloToday,
  toSaoPauloDateTime,
} from '@/shared/utils/sao-paulo-time';

describe('sao-paulo-time', () => {
  it('deve converter um instante UTC para data e hora de Brasília', () => {
    expect(toSaoPauloDateTime('2026-12-01T12:00:00Z')).toEqual({ date: '2026-12-01', time: '09:00' });
  });

  it('deve voltar para o dia anterior quando o UTC já virou o dia', () => {
    expect(toSaoPauloDateTime('2026-12-02T02:30:00Z')).toEqual({ date: '2026-12-01', time: '23:30' });
  });

  it('deve mostrar a meia-noite como 00:00 (e nao 24:00)', () => {
    expect(toSaoPauloDateTime('2026-12-25T03:00:00Z')).toEqual({ date: '2026-12-25', time: '00:00' });
  });

  it('deve devolver null para instante ilegivel', () => {
    expect(toSaoPauloDateTime('ontem')).toBeNull();
  });

  it('saoPauloToday deve usar a data de Brasilia e nao a do UTC', () => {
    expect(saoPauloToday(new Date('2026-12-02T01:30:00Z'))).toBe('2026-12-01');
    expect(saoPauloToday(new Date('2026-12-02T03:00:00Z'))).toBe('2026-12-02');
  });

  it('saoPauloOffsetMinutes deve ser -180 hoje e -120 no horario de verao historico', () => {
    expect(saoPauloOffsetMinutes(Date.parse('2026-12-01T12:00:00Z'))).toBe(-180);
    expect(saoPauloOffsetMinutes(Date.parse('2019-01-15T12:00:00Z'))).toBe(-120);
  });

  it('saoPauloOffsetMinutes deve ignorar os milissegundos', () => {
    expect(saoPauloOffsetMinutes(Date.parse('2026-12-01T12:00:00.999Z'))).toBe(-180);
  });

  it('saoPauloLocalToInstant deve converter data e hora locais para UTC', () => {
    expect(saoPauloLocalToInstant('2026-12-25', '00:00')).toBe('2026-12-25T03:00:00Z');
    expect(saoPauloLocalToInstant('2026-12-31', '22:00')).toBe('2027-01-01T01:00:00Z');
    expect(saoPauloLocalToInstant('2026-12-24', '10:00')).toBe('2026-12-24T13:00:00Z');
  });

  it('saoPauloLocalToInstant deve obter o offset do Intl (horario de verao historico)', () => {
    expect(saoPauloLocalToInstant('2019-01-15', '10:00')).toBe('2019-01-15T12:00:00Z');
  });

  it('saoPauloLocalToInstant deve acertar a virada do offset (fim do horario de verao 2019-02-16)', () => {
    // 2019-02-16 23:00 ainda é -02:00; 2019-02-17 00:00 já é -03:00 (relógio recuou à meia-noite)
    expect(saoPauloLocalToInstant('2019-02-16', '23:00')).toBe('2019-02-17T01:00:00Z');
    expect(saoPauloLocalToInstant('2019-02-17', '12:00')).toBe('2019-02-17T15:00:00Z');
  });

  it.each([
    ['2026-02-30', '10:00'],
    ['01/12/2026', '10:00'],
    ['2026-12-01', '24:00'],
    ['2026-12-01', '9:00'],
    ['', ''],
  ])('saoPauloLocalToInstant deve devolver null para %s %s', (date, time) => {
    expect(saoPauloLocalToInstant(date, time)).toBeNull();
  });
});

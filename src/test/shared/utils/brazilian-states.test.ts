import { BRAZILIAN_STATES, isBrazilianState } from '@/shared/utils/brazilian-states';

describe('BRAZILIAN_STATES', () => {
  it('deve ter as 27 UFs, sem repetidas, com rotulo "SIGLA — Nome"', () => {
    expect(BRAZILIAN_STATES).toHaveLength(27);
    expect(new Set(BRAZILIAN_STATES.map((state) => state.value)).size).toBe(27);
    expect(BRAZILIAN_STATES[0]).toEqual({ value: 'AC', label: 'AC — Acre' });
    expect(BRAZILIAN_STATES.at(-1)).toEqual({ value: 'TO', label: 'TO — Tocantins' });
    expect(BRAZILIAN_STATES.find((state) => state.value === 'SP')?.label).toBe('SP — São Paulo');
  });
});

describe('isBrazilianState', () => {
  it.each(['AC', 'SP', 'TO'])('%s e valida', (value) => {
    expect(isBrazilianState(value)).toBe(true);
  });

  it.each(['', 'XX', 'sp', 'constructor', '__proto__', 'SP '])('"%s" nao e valida', (value) => {
    expect(isBrazilianState(value)).toBe(false);
  });
});

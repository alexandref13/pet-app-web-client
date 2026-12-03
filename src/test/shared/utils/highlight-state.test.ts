import { readHighlightIds, toHighlightState } from '@/shared/utils/highlight-state';

describe('highlight-state', () => {
  it('deve montar e ler o estado com os ids (cópia, sem aliasing)', () => {
    const ids = ['0193a0b2-7c4e-7000-8000-0000000000b1', 'a1'];

    const state = toHighlightState(ids);

    expect(state).toEqual({ highlightAppointmentIds: ids });
    expect(state.highlightAppointmentIds).not.toBe(ids);
    expect(readHighlightIds(state)).toEqual(ids);
  });

  it.each([
    ['sem estado', null],
    ['texto', 'x'],
    ['objeto sem a chave', {}],
    ['não é lista', { highlightAppointmentIds: 'a1' }],
    ['elemento que não é texto', { highlightAppointmentIds: ['a1', 5] }],
    ['id vazio', { highlightAppointmentIds: [''] }],
    ['id com caracteres fora do padrão', { highlightAppointmentIds: ['a1/../x'] }],
    ['id com espaço', { highlightAppointmentIds: ['a 1'] }],
    ['id com mais de 64 caracteres', { highlightAppointmentIds: ['a'.repeat(65)] }],
    ['mais de 50 ids', { highlightAppointmentIds: Array.from({ length: 51 }, (_, index) => `a${index}`) }],
  ])('deve devolver [] quando o estado é inválido: %s', (_name, state) => {
    expect(readHighlightIds(state)).toEqual([]);
  });

  it('deve aceitar exatamente 50 ids e id de 64 caracteres', () => {
    const fifty = Array.from({ length: 50 }, (_, index) => `a${index}`);

    expect(readHighlightIds({ highlightAppointmentIds: fifty })).toHaveLength(50);
    expect(readHighlightIds({ highlightAppointmentIds: ['a'.repeat(64)] })).toHaveLength(1);
  });
});

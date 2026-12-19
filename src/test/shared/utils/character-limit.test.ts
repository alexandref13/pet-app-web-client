import {
  characterCountLabel,
  characterLimitLevel,
  characterLimitMessage,
} from '@/shared/utils/character-limit';

describe('character-limit', () => {
  it.each([
    [0, 0],
    [449, 0],
    [450, 1],
    [489, 1],
    [490, 2],
    [499, 2],
    [500, 3],
    [520, 3],
  ])('%i de 500 → nivel %i', (length, level) => {
    expect(characterLimitLevel(length, 500)).toBe(level);
  });

  it.each([
    [450, 'Restam 50 caracteres.'],
    [490, 'Restam 10 caracteres.'],
    [499, 'Resta 1 caractere.'],
    [500, 'Limite de 500 caracteres atingido.'],
    [510, 'Limite de 500 caracteres atingido.'],
  ])('mensagem com %i de 500', (length, message) => {
    expect(characterLimitMessage(length, 500)).toBe(message);
  });

  it('contador "n/max"', () => {
    expect(characterCountLabel(0, 500)).toBe('0/500');
    expect(characterCountLabel(123, 500)).toBe('123/500');
  });
});

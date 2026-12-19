import { resultsSummary } from '@/modules/stores/service/store-formatters';

describe('store-formatters', () => {
  it.each([
    [0, '', '0 lojas'],
    [1, '', '1 loja'],
    [24, '', '24 lojas'],
    [1, 'amigo', '1 loja para “amigo”'],
    [3, 'pet', '3 lojas para “pet”'],
  ])('resumo de %i com "%s" → %s', (total, term, expected) => {
    expect(resultsSummary(total, term)).toBe(expected);
  });
});

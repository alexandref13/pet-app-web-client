import { MAX_SEARCH_LENGTH, parseExploreParams, toExploreSearch } from '@/modules/stores/service/explore-params';

const parse = (search: string) => parseExploreParams(new URLSearchParams(search));

describe('explore-params', () => {
  it('sem parâmetros: página 1, sem busca, URL canônica vazia', () => {
    expect(parse('')).toEqual({ page: 1, term: '', canonicalSearch: '' });
  });

  it('lê busca e página', () => {
    expect(parse('?busca=banho&pagina=3')).toEqual({ page: 3, term: 'banho', canonicalSearch: '?busca=banho&pagina=3' });
  });

  it.each(['0', '-2', 'abc', '1.5', '2e3', ''])('pagina inválida "%s" → 1', (value) => {
    expect(parse(`?pagina=${value}`).page).toBe(1);
  });

  it('apara a busca e corta em 120 caracteres', () => {
    const long = `  ${'a'.repeat(MAX_SEARCH_LENGTH + 10)}`;

    expect(parse('?busca=%20%20pet%20shop%20%20').term).toBe('pet shop');
    expect(parse(`?busca=${long}`).term).toBe('a'.repeat(MAX_SEARCH_LENGTH));
    expect(MAX_SEARCH_LENGTH).toBe(120);
  });

  it('ignora parâmetros desconhecidos (ex.: servico do design) e os tira da URL canônica', () => {
    expect(parse('?servico=banho-e-tosa&busca=amigo')).toEqual({
      page: 1,
      term: 'amigo',
      canonicalSearch: '?busca=amigo',
    });
  });

  it('escreve só valores fora do padrão (sem pagina=1, sem busca vazia)', () => {
    expect(toExploreSearch({ page: 1, term: '' })).toBe('');
    expect(toExploreSearch({ page: 1, term: 'pet shop' })).toBe('?busca=pet+shop');
    expect(toExploreSearch({ page: 2, term: '' })).toBe('?pagina=2');
    expect(toExploreSearch({ page: 4, term: 'gato' })).toBe('?busca=gato&pagina=4');
  });
});

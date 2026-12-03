import { isSameSearch, parsePageParam } from '@/shared/utils/search-params';

describe('parsePageParam', () => {
  it.each([
    ['2', 2],
    ['10', 10],
    ['01', 1],
    ['0001', 1],
    ['007', 7],
    [String(Number.MAX_SAFE_INTEGER), Number.MAX_SAFE_INTEGER],
  ])('deve ler %s como %i', (value, page) => {
    expect(parsePageParam(value)).toBe(page);
  });

  it.each([null, '', '0', '-1', 'abc', '1.5', '2e3', ' 2', '2 ', '９', String(Number.MAX_SAFE_INTEGER + 2)])(
    'deve cair na pagina 1 para %s',
    (value) => {
      expect(parsePageParam(value)).toBe(1);
    },
  );
});

describe('isSameSearch', () => {
  it('deve ignorar a ordem dos parametros', () => {
    expect(isSameSearch('?a=1&b=2', '?b=2&a=1')).toBe(true);
  });

  it('deve tratar vazio e "?" como iguais e detectar diferencas', () => {
    expect(isSameSearch('', '?')).toBe(true);
    expect(isSameSearch('?pagina=2', '')).toBe(false);
    expect(isSameSearch('?pagina=2', '?pagina=3')).toBe(false);
  });
});

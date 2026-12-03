import { readListSearch, readNotice } from '@/shared/utils/location-state';

describe('readNotice', () => {
  it('deve devolver o aviso texto nao vazio', () => {
    expect(readNotice({ notice: 'Salvo.' })).toBe('Salvo.');
  });

  it.each([null, undefined, 'x', 42, {}, { notice: '' }, { notice: 3 }])('deve devolver null para %j', (state) => {
    expect(readNotice(state)).toBeNull();
  });
});

describe('readListSearch', () => {
  it.each([
    ['', ''],
    ['?pagina=2', '?pagina=2'],
    ['?busca=x&pagina=3', '?busca=x&pagina=3'],
  ])('deve aceitar %j', (listSearch, expected) => {
    expect(readListSearch({ listSearch })).toBe(expected);
  });

  it.each([null, undefined, 42, 'x', {}, { listSearch: '/x' }, { listSearch: 'pagina=2' }, { listSearch: 42 }, { listSearch: null }])(
    'deve devolver null para %j',
    (state) => {
      expect(readListSearch(state)).toBeNull();
    },
  );
});

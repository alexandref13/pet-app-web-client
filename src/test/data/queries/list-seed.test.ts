import { QueryClient } from '@tanstack/react-query';

import { listSeed } from '@/data/queries/list-seed';

type Item = { id: string; name: string };

const LISTS = ['things', 'list'] as const;
const NOW = new Date('2026-11-29T10:00:00Z').getTime();

function seed(client: QueryClient, id: string) {
  return listSeed<Item>(client, LISTS, id);
}

describe('listSeed (WEB-016 F2)', () => {
  let client: QueryClient;

  beforeEach(() => {
    client = new QueryClient();
  });

  it('deve devolver o item da lista e a idade da lista', () => {
    client.setQueryData([...LISTS, { page: 0 }], { items: [{ id: 'a', name: 'Antigo' }] }, { updatedAt: NOW - 60_000 });

    expect(seed(client, 'a').initialData()).toEqual({ id: 'a', name: 'Antigo' });
    expect(seed(client, 'a').initialDataUpdatedAt()).toBe(NOW - 60_000);
  });

  it('deve devolver nada quando nenhuma lista tem o id (e nao inventar idade)', () => {
    client.setQueryData([...LISTS, { page: 0 }], { items: [{ id: 'a', name: 'A' }] });

    expect(seed(client, 'b').initialData()).toBeUndefined();
    expect(seed(client, 'b').initialDataUpdatedAt()).toBeUndefined();
  });

  it('deve valer 0 quando a lista esta invalidada (semeia, mas nasce velho)', () => {
    client.setQueryData([...LISTS, { page: 0 }], { items: [{ id: 'a', name: 'A' }] }, { updatedAt: NOW - 1000 });
    void client.invalidateQueries({ queryKey: LISTS, refetchType: 'none' });

    expect(seed(client, 'a').initialData()).toEqual({ id: 'a', name: 'A' });
    expect(seed(client, 'a').initialDataUpdatedAt()).toBe(0);
  });

  it('deve preferir a lista buscada mais recentemente', () => {
    client.setQueryData([...LISTS, { page: 0 }], { items: [{ id: 'a', name: 'Da pagina' }] }, { updatedAt: NOW - 60_000 });
    client.setQueryData([...LISTS, { q: 'a' }], { items: [{ id: 'a', name: 'Da busca' }] }, { updatedAt: NOW - 10_000 });

    expect(seed(client, 'a').initialData()?.name).toBe('Da busca');
    expect(seed(client, 'a').initialDataUpdatedAt()).toBe(NOW - 10_000);
  });

  it('deve preferir uma lista valida e mais velha a uma invalidada e mais nova', () => {
    client.setQueryData([...LISTS, { page: 0 }], { items: [{ id: 'a', name: 'Valida' }] }, { updatedAt: NOW - 60_000 });
    client.setQueryData([...LISTS, { q: 'a' }], { items: [{ id: 'a', name: 'Invalidada' }] }, { updatedAt: NOW - 10_000 });
    client.getQueryCache().find({ queryKey: [...LISTS, { q: 'a' }] })?.invalidate();

    expect(seed(client, 'a').initialData()?.name).toBe('Valida');
    expect(seed(client, 'a').initialDataUpdatedAt()).toBe(NOW - 60_000);
  });

  it.each([
    ['sem dado', undefined],
    ['sem items', {}],
    ['items que nao e lista', { items: 'x' }],
    ['null', null],
  ])('deve ignorar uma lista %s', (_name, data) => {
    client.setQueryData([...LISTS, { page: 0 }], data);

    expect(seed(client, 'a').initialData()).toBeUndefined();
  });

  it('deve ignorar queries de outra raiz (detalhes) com o mesmo formato', () => {
    client.setQueryData(['things', 'detail', 'a'], { items: [{ id: 'a', name: 'Detalhe' }] });

    expect(seed(client, 'a').initialData()).toBeUndefined();
  });
});

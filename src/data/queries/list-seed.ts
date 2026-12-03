import type { QueryClient, QueryKey } from '@tanstack/react-query';

type Seed<T> = { item: T; updatedAt: number };

// Procura o item nas listas em cache (state.data.items) e fica com a lista buscada mais recentemente. Lista marcada como
// inválida vale 0: semeia a tela, mas o detalhe nasce velho e refaz em segundo plano.
function findSeed<T extends { id: string }>(queryClient: QueryClient, listsKey: QueryKey, id: string): Seed<T> | undefined {
  let best: Seed<T> | undefined;
  for (const query of queryClient.getQueryCache().findAll({ queryKey: listsKey })) {
    const items = (query.state.data as { items?: unknown } | undefined)?.items;
    if (!Array.isArray(items)) continue;
    const item = (items as T[]).find((entry) => entry.id === id);
    if (!item) continue;
    const updatedAt = query.state.isInvalidated ? 0 : query.state.dataUpdatedAt;
    if (!best || updatedAt > best.updatedAt) best = { item, updatedAt };
  }
  return best;
}

// Detalhe semeado pela lista: o contrato devolve o mesmo objeto nas duas respostas. Só vale na criação da query (um detalhe
// já em cache vence) e a idade vem da lista, senão o seed contaria como fresco pelo staleTime inteiro.
export function listSeed<T extends { id: string }>(queryClient: QueryClient, listsKey: QueryKey, id: string) {
  return {
    initialData: (): T | undefined => findSeed<T>(queryClient, listsKey, id)?.item,
    initialDataUpdatedAt: (): number | undefined => findSeed<T>(queryClient, listsKey, id)?.updatedAt,
  };
}

// O detalhe em cache é só o seed da lista: nenhuma resposta do detalhe nem escrita (setQueryData) o confirmou (dataUpdateCount 0).
// Lido do estado, fora do resultado do useQuery: espalhar o resultado desliga o tracked props do React Query (um render a mais por refetch)
export function isSeedOnly(queryClient: QueryClient, detailKey: QueryKey): boolean {
  const state = queryClient.getQueryState(detailKey);
  return state?.data !== undefined && state.dataUpdateCount === 0;
}

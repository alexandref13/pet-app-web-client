import type { QueryClient } from '@tanstack/react-query';

import { petsKeys } from '@/data/queries/pets-keys';

// Remover o detalhe com a página ainda montada (durante a navegação) faria o observador recriar a query e disparar
// outro GET (e piscar "Pet não encontrado."). Então: cancela agora e remove quando o último observador sair.
export function removeDetailWhenUnobserved(queryClient: QueryClient, petId: string): void {
  const queryKey = petsKeys.detail(petId);
  const cache = queryClient.getQueryCache();
  const query = cache.find({ queryKey, exact: true });
  if (!query) return;
  if (query.getObserversCount() === 0) {
    queryClient.removeQueries({ queryKey, exact: true });
    return;
  }
  void queryClient.cancelQueries({ queryKey, exact: true });
  const unsubscribe = cache.subscribe((event) => {
    if (event.query !== query) return;
    if (event.type === 'removed') {
      unsubscribe();
      return;
    }
    if (event.type === 'observerRemoved' && query.getObserversCount() === 0) {
      unsubscribe();
      cache.remove(query);
    }
  });
}

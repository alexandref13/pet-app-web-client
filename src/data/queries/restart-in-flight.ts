import type { QueryClient, QueryKey } from '@tanstack/react-query';

// Depois de gravar a resposta de uma escrita no cache (setQueryData), um GET que já estava em andamento antes dela
// traria o estado antigo e desfaria a escrita. Refaz só esse GET (cancela e recomeça); sem GET em andamento não pede nada.
// Sem await: a mutation não fica pendente esperando a recarga.
export function restartInFlight(queryClient: QueryClient, queryKey: QueryKey): void {
  void queryClient.refetchQueries({ queryKey, predicate: (query) => query.state.fetchStatus === 'fetching' });
}

import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';

import { NETWORK_ERROR, TIMEOUT, isApiError } from '@/data/datasource/api-error';
import { FRESHNESS } from '@/data/queries/query-freshness';
import { recordUnexpectedError } from '@/shared/error-reporter/error-reporter';

const MAX_RETRIES = 2;

// Só repete falhas de rede/timeout; erros 4xx/5xx do backend não são repetidos
export function shouldRetry(failureCount: number, error: unknown): boolean {
  return failureCount < MAX_RETRIES && isApiError(error) && (error.code === NETWORK_ERROR || error.code === TIMEOUT);
}

// Só o primeiro item da chave (nome estático do módulo): o resto pode ter busca, ids, datas
function queryRootOf(queryKey: readonly unknown[]): { queryRoot?: string } {
  const [root] = queryKey;
  return typeof root === 'string' ? { queryRoot: root } : {};
}

export function createQueryClient(): QueryClient {
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (error, query) => {
        recordUnexpectedError(error, { source: 'query', ...queryRootOf(query.queryKey) });
      },
    }),
    mutationCache: new MutationCache({
      onError: (error) => {
        // Variáveis e contexto da mutation nunca vão ao reporter (senhas, telefones, e-mails)
        recordUnexpectedError(error, { source: 'mutation' });
      },
    }),
    defaultOptions: {
      queries: { retry: shouldRetry, staleTime: FRESHNESS.live },
      mutations: { retry: false },
    },
  });
  return client;
}

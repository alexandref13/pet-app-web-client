import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { seedMe } from './session';

// QueryClient de teste que o teste consegue espiar (invalidateQueries, getQueryData).
// Já com o /me de um cliente no cache; troque com seedMe(client, outroUsuario).
export function createTestClient(): QueryClient {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false, gcTime: Infinity } },
  });
  seedMe(client);
  return client;
}

export function makeWrapper(client: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

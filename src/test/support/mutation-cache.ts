import { act } from '@testing-library/react';
import type { QueryClient } from '@tanstack/react-query';

// Senha, código e reset_token não ficam em `state.variables` com a página ainda montada (gcTime: 0 + reset()).
// Porta do helper do mobile (mobile/src/test/support/mutation-cache.ts).
export async function expectNoSecretsInMutationCache(client: QueryClient): Promise<void> {
  await act(async () => new Promise((resolve) => setTimeout(resolve, 0)));
  const kept = client
    .getMutationCache()
    .getAll()
    .filter((mutation) => mutation.state.variables !== undefined);
  expect(kept).toEqual([]);
}

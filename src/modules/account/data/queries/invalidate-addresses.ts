import type { QueryClient } from '@tanstack/react-query';

import { meKeys } from '@/data/queries/me-keys';

import { addressesKeys } from './addresses-keys';

// A lista sempre é buscada de novo; o /me (que guarda só o endereço padrão) só quando o padrão pode ter mudado
// (regra do mobile, MOB-025). Sem await: a mutation não fica pendente esperando a recarga.
export function invalidateAddresses(queryClient: QueryClient, { includeProfile }: { includeProfile: boolean }): void {
  void queryClient.invalidateQueries({ queryKey: addressesKeys.list() });
  if (includeProfile) void queryClient.invalidateQueries({ queryKey: meKeys.all });
}

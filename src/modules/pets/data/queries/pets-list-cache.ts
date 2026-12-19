import type { QueryClient } from '@tanstack/react-query';

import { FRESHNESS } from '@/data/queries/query-freshness';

import type { Pet, PetList } from '@/data/models/pet';

import { petsKeys } from '@/data/queries/pets-keys';

// Contrato (../backend/docs/api/pets.md): GET /me/pets devolve o mesmo PetResponse do GET /me/pets/{id}, ordenado
// por nome; o PUT nunca muda id nem created_at. Por isso a lista "fresca" pode receber a linha editada (sem mudar o
// nome, que decide a ordem) ou perder a linha excluída sem ser buscada de novo (MOB-026).

type FreshList = { items: Pet[]; dataUpdatedAt: number };

// A lista só serve de fonte quando é confiável: sucesso, sem GET em andamento (ele sobrescreveria a escrita), não
// invalidada e dentro da janela de frescor `profile`
function readFreshList(queryClient: QueryClient): FreshList | undefined {
  const state = queryClient.getQueryState<PetList>(petsKeys.list());
  if (!state || state.status !== 'success' || state.fetchStatus !== 'idle' || state.isInvalidated) return undefined;
  if (!state.data || Date.now() - state.dataUpdatedAt >= FRESHNESS.profile) return undefined;
  return { items: state.data.items, dataUpdatedAt: state.dataUpdatedAt };
}

// `update` devolve os novos itens, ou null quando não dá para escrever (quem chama invalida a lista).
// Mantém o dataUpdatedAt: uma escrita local não estende a janela de frescor confirmada pelo servidor.
export function writeFreshPetsList(queryClient: QueryClient, update: (items: Pet[]) => Pet[] | null): boolean {
  const fresh = readFreshList(queryClient);
  if (!fresh) return false;
  const items = update(fresh.items);
  if (!items) return false;
  queryClient.setQueryData<PetList>(petsKeys.list(), { items }, { updatedAt: fresh.dataUpdatedAt });
  return true;
}

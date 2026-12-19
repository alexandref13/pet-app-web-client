import type { InfiniteData, QueryClient } from '@tanstack/react-query';

import type { Appointment, AppointmentPage, AppointmentScope } from '@/data/models/appointment';
import { appointmentsKeys } from '@/data/queries/appointments-keys';
import { FRESHNESS } from '@/data/queries/query-freshness';

// Porta de mobile/.../appointments-list-cache.ts (WC-007). Contrato (appointments.md): GET /me/appointments devolve
// objetos de agendamento e GET /me/appointments/{id} devolve o mesmo objeto. `upcoming` = SCHEDULED futuros
// (crescente) e `past` = o resto (decrescente): cancelar tira a linha de Próximos e a põe em Anteriores. Só as duas
// chaves exatas list(scope) valem aqui; a agenda do pet (petUpcoming) tem outro formato e nunca é fonte. O listSeed
// genérico não serve: lê data.items (não as páginas da infinite query) e aceita lista invalidada

const SCOPES: readonly AppointmentScope[] = ['upcoming', 'past'];

type ListState = { data: InfiniteData<AppointmentPage>; dataUpdatedAt: number };

// Lista confiável como fonte: sucesso, sem fetch em voo (um GET em voo sobrescreveria a escrita), não invalidada e
// dentro da janela de FRESHNESS.live
function readFreshState(queryClient: QueryClient, scope: AppointmentScope): ListState | undefined {
  const state = queryClient.getQueryState<InfiniteData<AppointmentPage>>(appointmentsKeys.list(scope));
  if (!state || state.status !== 'success' || state.fetchStatus !== 'idle' || state.isInvalidated) return undefined;
  if (!state.data || Date.now() - state.dataUpdatedAt >= FRESHNESS.live) return undefined;
  return { data: state.data, dataUpdatedAt: state.dataUpdatedAt };
}

// O agendamento da lista fresca mais recente que o contém
export function findInFreshAppointmentLists(
  queryClient: QueryClient,
  id: string,
): { appointment: Appointment; dataUpdatedAt: number } | undefined {
  let found: { appointment: Appointment; dataUpdatedAt: number } | undefined;
  for (const scope of SCOPES) {
    const state = readFreshState(queryClient, scope);
    if (!state) continue;
    for (const page of state.data.pages) {
      const appointment = page.items.find((item) => item.id === id);
      if (appointment && (!found || state.dataUpdatedAt > found.dataUpdatedAt)) {
        found = { appointment, dataUpdatedAt: state.dataUpdatedAt };
      }
    }
  }
  return found;
}

// Tira a linha de Próximos só com TODAS as páginas carregadas: a lista é paginada por offset e remover uma linha
// deslocaria as páginas que ainda vão ser buscadas. Mantém pageParams, as outras páginas e o dataUpdatedAt (a escrita
// parcial não pode fazer o resto parecer fresco). false = não deu: invalidar
export function removeFromFreshUpcomingList(queryClient: QueryClient, id: string): boolean {
  const state = readFreshState(queryClient, 'upcoming');
  if (!state) return false;
  const lastPage = state.data.pages[state.data.pages.length - 1];
  if (!lastPage || lastPage.page + 1 < lastPage.totalPages) return false;
  const holder = state.data.pages.findIndex((page) => page.items.some((item) => item.id === id));
  if (holder === -1) return false;
  // O total ("N agendamentos") cai junto em todas as páginas: a Agenda lê o da última
  const pages = state.data.pages.map((page, index) => ({
    ...page,
    items: index === holder ? page.items.filter((item) => item.id !== id) : page.items,
    totalItems: Math.max(0, page.totalItems - 1),
  }));
  queryClient.setQueryData(appointmentsKeys.list('upcoming'), { ...state.data, pages }, { updatedAt: state.dataUpdatedAt });
  return true;
}

import { useMemo, useState } from 'react';

import type { Appointment, AppointmentScope } from '@/data/models/appointment';
import { useAppointmentsInfiniteQuery } from '@/data/queries/use-appointments-infinite-query';
import { getErrorMessage } from '@/shared/helpers/get-error-message';

import {
  appointmentsCountLabel,
  EMPTY_PAST_TITLE,
  EMPTY_UPCOMING_DESCRIPTION,
  EMPTY_UPCOMING_TITLE,
  LOADING_APPOINTMENTS_LABEL,
  MORE_APPOINTMENTS_LOADED,
} from '../service/agenda-copy';
import { toAppointmentListItemView } from '../service/appointment-formatters';

const EMPTY_TEXTS: Record<AppointmentScope, { title: string; description: string | undefined }> = {
  upcoming: { title: EMPTY_UPCOMING_TITLE, description: EMPTY_UPCOMING_DESCRIPTION },
  past: { title: EMPTY_PAST_TITLE, description: undefined },
};

// A lista pode mudar entre páginas (paginação por offset): o mesmo agendamento não aparece duas vezes
function dedupeById(items: Appointment[]): Appointment[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

// "Mostrar mais" pedido nesta aba, a partir de quantas páginas (o anúncio só vale quando chega uma página nova)
type MoreRequest = { scope: AppointmentScope; fromPages: number };

// Agenda (porta de use-my-appointments do mobile): a aba vem da URL (a página é dona dela); cada aba tem o seu cache
// e o da outra não é tocado. "Mostrar mais" no lugar da rolagem infinita; a lista fica quando a recarga ou a próxima
// página falham
export function useAgenda(scope: AppointmentScope) {
  const query = useAppointmentsInfiniteQuery(scope);
  const { data, error, isPending, isError, isFetching, isFetchingNextPage, isFetchNextPageError, hasNextPage } = query;
  const hasNoData = data === undefined;

  const items = useMemo(
    () => dedupeById((data?.pages ?? []).flatMap((page) => page.items)).map(toAppointmentListItemView),
    [data],
  );
  const pageCount = data?.pages.length ?? 0;
  const totalItems = data?.pages[data.pages.length - 1]?.totalItems ?? 0;
  const isEmpty = !hasNoData && items.length === 0;

  const [moreRequest, setMoreRequest] = useState<MoreRequest | null>(null);
  // Outra aba: o pedido antigo não vale mais (voltar à aba não repete "Mais agendamentos carregados")
  if (moreRequest !== null && moreRequest.scope !== scope) setMoreRequest(null);
  const isMoreLoaded = moreRequest !== null && moreRequest.scope === scope && pageCount > moreRequest.fromPages;

  // Região sempre montada (role="status"): carregando → total → mais carregados. Fica vazia enquanto a próxima página
  // chega (o mesmo texto de novo é anunciado de novo) e no erro (o alerta fala)
  let announcement: string;
  if (hasNoData) announcement = isPending && !isError ? LOADING_APPOINTMENTS_LABEL : '';
  else if (isFetchingNextPage) announcement = '';
  else if (isMoreLoaded) announcement = MORE_APPOINTMENTS_LOADED;
  else if (isFetchNextPageError) announcement = '';
  else announcement = isEmpty ? EMPTY_TEXTS[scope].title : appointmentsCountLabel(totalItems);

  const requestMore = (): void => {
    setMoreRequest({ scope, fromPages: pageCount });
    void query.fetchNextPage({ cancelRefetch: false });
  };

  return {
    items,
    announcement,
    isLoading: hasNoData && isPending && !isError,
    // Falha de recarga com itens em cache mantém a lista
    isError: hasNoData && isError,
    errorMessage: getErrorMessage(error),
    isEmpty,
    emptyTitle: EMPTY_TEXTS[scope].title,
    emptyDescription: EMPTY_TEXTS[scope].description,
    hasMore: !isEmpty && hasNextPage,
    isLoadingMore: isFetchingNextPage,
    isLoadMoreError: isFetchNextPageError,
    retry: () => void query.refetch(),
    // Não pede outra página com requisição em andamento nem depois de falha (o mesmo botão vira "Tentar novamente")
    loadMore: () => {
      if (hasNextPage && !isFetching && !isFetchNextPageError) requestMore();
    },
    retryLoadMore: () => {
      if (!isFetching) requestMore();
    },
  };
}

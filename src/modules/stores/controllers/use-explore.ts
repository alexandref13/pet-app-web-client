import { useEffect, useRef, useState } from 'react';

import type { StorePage } from '@/data/models/store';
import { useStoresQuery } from '@/data/queries/use-stores-query';
import { getErrorMessage } from '@/shared/helpers/get-error-message';
import { toStoreCardView } from '@/shared/utils/store-card-view';

import { MAX_SEARCH_LENGTH, type ExploreUrlParams } from '../service/explore-params';
import { resultsSummary } from '../service/store-formatters';

export const SEARCH_DEBOUNCE_MS = 300;
export const LOADING_STORES_LABEL = 'Carregando lojas';
export const EMPTY_STORES_TITLE = 'Nenhuma loja com serviços';
export const EMPTY_STORES_DESCRIPTION = 'Volte mais tarde.';
export const EMPTY_SEARCH_TITLE = 'Nenhuma loja encontrada';
export const EMPTY_SEARCH_DESCRIPTION = 'Tente buscar por outro nome.';
export const CLEAR_SEARCH_LABEL = 'Limpar busca';

type UseExploreParams = {
  // 1-based, vindo da URL já normalizada
  page: number;
  term: string;
  // A página é dona da URL; o controller não importa React Router
  onParamsChange: (next: ExploreUrlParams, options: { replace: boolean }) => void;
};

function normalizeTerm(text: string): string {
  return text.trim().slice(0, MAX_SEARCH_LENGTH).trim();
}

// Explorar (MOB-011/027 ServiceStoreList; desenho do use-product-list do dashboard): lojas com serviços, busca por
// nome com pausa de 300 ms, página na URL, página além da última corrigida e resumo anunciado só no resultado novo
export function useExplore({ page, term, onParamsChange }: UseExploreParams) {
  const query = useStoresQuery({ offer: 'services', q: term, page: page - 1 });
  const { data, isPlaceholderData } = query;

  // Busca: um termo aplicado + um único timer cancelável + ref com o último texto digitado
  // (um hook de valor debounced aplicaria um termo velho se o Enter vier no mesmo lote da última tecla)
  const [searchText, setSearchText] = useState(term);
  const [syncedTerm, setSyncedTerm] = useState(term);
  const latestTextRef = useRef(term);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestRef = useRef({ term, onParamsChange });

  useEffect(() => {
    latestRef.current = { term, onParamsChange };
  });
  useEffect(() => {
    latestTextRef.current = searchText;
  }, [searchText]);
  useEffect(
    () => () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current);
    },
    [],
  );

  // URL → campo (voltar/avançar, link colado): ajusta o estado durante a renderização, sem efeito.
  // Digitar não briga com a URL porque o termo aplicado é o próprio texto aparado.
  if (term !== syncedTerm) {
    setSyncedTerm(term);
    if (term !== normalizeTerm(searchText)) setSearchText(term);
  }

  const cancelTimer = (): void => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const apply = (text: string): void => {
    const { term: currentTerm, onParamsChange: change } = latestRef.current;
    const next = normalizeTerm(text);
    // Termo novo volta para a página 1; digitar troca a entrada do histórico (replace)
    if (next !== currentTerm) change({ page: 1, term: next }, { replace: true });
  };

  const changeSearchText = (text: string): void => {
    latestTextRef.current = text;
    setSearchText(text);
    cancelTimer();
    if (text.trim() === '') {
      apply('');
      return;
    }
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      apply(latestTextRef.current);
    }, SEARCH_DEBOUNCE_MS);
  };

  const submitSearch = (): void => {
    cancelTimer();
    apply(latestTextRef.current);
  };

  const clearSearch = (): void => {
    cancelTimer();
    latestTextRef.current = '';
    setSearchText('');
    apply('');
  };

  const hasCurrentData = data !== undefined && !isPlaceholderData;
  const totalPages = data?.totalPages ?? 0;

  // Página além da última: vai para a última (ou para a 1 se não há nada), sem piscar o estado vazio
  const isOutOfRange = hasCurrentData && data.items.length === 0 && page > 1;
  useEffect(() => {
    if (!isOutOfRange) return;
    const { term: currentTerm, onParamsChange: change } = latestRef.current;
    change({ page: totalPages > 0 ? totalPages : 1, term: currentTerm }, { replace: true });
  }, [isOutOfRange, totalPages]);

  // Último resultado aplicado (para a falha ao trocar de página ou de busca)
  const [shown, setShown] = useState<StorePage | null>(null);
  if (hasCurrentData && !isOutOfRange && data !== shown) setShown(data);

  // Falha ao trocar de página/busca: a chave nova não tem dado (o placeholder some no erro), então fica o anterior.
  // Recarga em segundo plano que falha mantém o próprio dado em silêncio (como o dashboard).
  const isUpdateError = query.isError && data === undefined && shown !== null && shown.items.length > 0;
  const visible = data ?? (isUpdateError ? shown : undefined);
  const items = visible?.items ?? [];
  const totalItems = visible?.totalItems ?? 0;
  const cards = items.map(toStoreCardView);

  const isEmpty = hasCurrentData && totalItems === 0 && !isOutOfRange;
  const isSearchEmpty = isEmpty && term !== '';
  // Sem nada para mostrar: erro em tela cheia (dentro da coluna de resultados)
  const isError = query.isError && visible === undefined;
  const isLoading = !isError && (visible === undefined || isOutOfRange || (isPlaceholderData && cards.length === 0));
  const isPageLoading = isPlaceholderData || (query.isFetching && isUpdateError);

  // O texto só muda quando o resultado aplicado muda: enquanto chega o novo, fica o último anunciado
  const [summary, setSummary] = useState<string | null>(null);
  if (hasCurrentData && !isOutOfRange) {
    const next = resultsSummary(totalItems, term);
    if (next !== summary) setSummary(next);
  }

  // true quando a página mudou (a página move o foco para o resumo)
  const goToPage = (target: number): boolean => {
    if (target < 1 || target > (visible?.totalPages ?? 0) || target === page) return false;
    onParamsChange({ page: target, term }, { replace: false });
    return true;
  };

  return {
    searchText,
    changeSearchText,
    submitSearch,
    clearSearch,
    cards,
    page,
    totalPages: visible?.totalPages ?? 0,
    goToPage,
    isLoading,
    isError,
    isUpdateError,
    errorMessage: isError || isUpdateError ? getErrorMessage(query.error) : undefined,
    isPageLoading,
    isEmpty,
    isSearchEmpty,
    summary: isEmpty && term === '' ? null : summary,
    retry: () => void query.refetch(),
  };
}

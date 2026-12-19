import { useEffect, useRef } from 'react';
import { useLocation, useSearchParams } from 'react-router';

import { storeProfilePath } from '@/navigation/paths';
import { Button } from '@/shared/components/Button/Button';
import { EmptyState } from '@/shared/components/EmptyState/EmptyState';
import { ErrorState } from '@/shared/components/ErrorState/ErrorState';
import { StoreIcon } from '@/shared/components/Icon/icons';
import { Loading } from '@/shared/components/Loading/Loading';
import { Page } from '@/shared/components/Page/Page';
import { Pagination } from '@/shared/components/Pagination/Pagination';
import { StoreCard } from '@/shared/components/StoreCard/StoreCard';

import {
  CLEAR_SEARCH_LABEL,
  EMPTY_SEARCH_DESCRIPTION,
  EMPTY_SEARCH_TITLE,
  EMPTY_STORES_DESCRIPTION,
  EMPTY_STORES_TITLE,
  LOADING_STORES_LABEL,
  useExplore,
} from '../../../controllers/use-explore';
import { isSameSearch, parseExploreParams, toExploreSearch } from '../../../service/explore-params';
import { StoreSearch } from '../../components/StoreSearch/StoreSearch';

import styles from './ExplorePage.module.css';

export const EXPLORE_TITLE = 'Explorar';

// Explorar (design v1 · 03): lojas que oferecem serviços, busca por nome e página na URL (?busca=, ?pagina=).
// Pública para o visitante. A página é dona da URL; o controller só recebe termo/página e devolve as mudanças.
export function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const params = parseExploreParams(searchParams);

  // URL fora do formato canônico (pagina inválida, busca com espaços, parâmetros desconhecidos): troca a entrada
  useEffect(() => {
    if (!isSameSearch(params.canonicalSearch, location.search)) {
      setSearchParams(params.canonicalSearch, { replace: true });
    }
  }, [params.canonicalSearch, location.search, setSearchParams]);

  const explore = useExplore({
    page: params.page,
    term: params.term,
    onParamsChange: (next, { replace }) => setSearchParams(toExploreSearch(next), { replace }),
  });

  const searchInputRef = useRef<HTMLInputElement>(null);
  const summaryRef = useRef<HTMLParagraphElement>(null);

  const clearAndFocusSearch = (): void => {
    explore.clearSearch();
    searchInputRef.current?.focus();
  };

  // Troca de página: o foco vai para o resumo (início dos resultados), que entra na tela abaixo do cabeçalho fixo
  const changePage = (target: number): void => {
    if (!explore.goToPage(target)) return;
    const summary = summaryRef.current;
    summary?.scrollIntoView?.({ block: 'start' });
    summary?.focus({ preventScroll: true });
  };

  let content;
  if (explore.isError) {
    content = <ErrorState message={explore.errorMessage} onRetry={explore.retry} />;
  } else if (explore.isLoading) {
    content = <Loading label={LOADING_STORES_LABEL} />;
  } else if (explore.isSearchEmpty) {
    content = (
      <EmptyState
        icon={<StoreIcon />}
        title={EMPTY_SEARCH_TITLE}
        description={EMPTY_SEARCH_DESCRIPTION}
        action={<Button label={CLEAR_SEARCH_LABEL} variant="secondary" onClick={clearAndFocusSearch} />}
      />
    );
  } else if (explore.isEmpty) {
    content = <EmptyState icon={<StoreIcon />} title={EMPTY_STORES_TITLE} description={EMPTY_STORES_DESCRIPTION} />;
  } else {
    content = (
      <>
        <ul className={styles.grid} aria-busy={explore.isPageLoading || undefined}>
          {explore.cards.map((store) => (
            <li key={store.id} className={styles.item}>
              <StoreCard
                name={store.name}
                imageUrl={store.imageUrl}
                addressLabel={store.addressLabel}
                to={storeProfilePath(store.id)}
              />
            </li>
          ))}
        </ul>
        {/* Falha ao trocar de página: a lista anterior fica e o erro aparece com "Tentar novamente" */}
        {explore.isUpdateError ? <ErrorState message={explore.errorMessage} onRetry={explore.retry} /> : null}
        <Pagination
          page={explore.page}
          totalPages={explore.totalPages}
          onPageChange={changePage}
          isBusy={explore.isPageLoading}
        />
      </>
    );
  }

  return (
    <Page title={EXPLORE_TITLE}>
      <div className={styles.layout}>
        <StoreSearch
          inputRef={searchInputRef}
          value={explore.searchText}
          onChange={explore.changeSearchText}
          onSubmit={explore.submitSearch}
          onClear={clearAndFocusSearch}
        />
        <div className={styles.results}>
          <p ref={summaryRef} role="status" tabIndex={-1} className={styles.summary}>
            {explore.summary}
          </p>
          {content}
        </div>
      </div>
    </Page>
  );
}

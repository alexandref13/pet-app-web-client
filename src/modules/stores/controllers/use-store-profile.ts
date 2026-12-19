import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef } from 'react';

import { getErrorMessage } from '@/shared/helpers/get-error-message';
import { hasApiErrorCode, MALFORMED_REQUEST, STORE_NOT_FOUND } from '@/shared/helpers/has-api-error-code';

import { storesKeys } from '../data/queries/stores-keys';
import { useStoreProfileQuery } from '../data/queries/use-store-profile-query';
import {
  STORE_NOT_FOUND_TITLE,
  STORE_PAGE_LOADING_TITLE,
  toStoreProfileView,
} from '../service/store-profile-formatters';

// Perfil da loja (MOB-017): o id vem da página (o controller não importa React Router). Loja que sumiu (404) ou id
// mal formado (400) = "indisponível" só sem perfil em cache; falha de recarga com perfil em cache fica em silêncio.
export function useStoreProfile(storeId: string) {
  const queryClient = useQueryClient();
  const query = useStoreProfileQuery(storeId);
  const { data, error } = query;
  const hasNoData = data === undefined;

  const isStoreGone = hasNoData && query.isError && hasApiErrorCode(error, STORE_NOT_FOUND);
  const isNotFound = isStoreGone || (hasNoData && query.isError && hasApiErrorCode(error, MALFORMED_REQUEST));
  const isError = hasNoData && query.isError && !isNotFound;

  // A loja sumiu: as listas de lojas em cache estão desatualizadas (uma vez por id; o 400 é URL digitada, não invalida)
  const invalidatedIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!isStoreGone || invalidatedIdRef.current === storeId) return;
    invalidatedIdRef.current = storeId;
    void queryClient.invalidateQueries({ queryKey: storesKeys.lists() });
  }, [isStoreGone, storeId, queryClient]);

  const view = useMemo(() => (data ? toStoreProfileView(data) : null), [data]);

  let pageTitle = STORE_PAGE_LOADING_TITLE;
  if (isNotFound) pageTitle = STORE_NOT_FOUND_TITLE;
  else if (view) pageTitle = view.name;

  return {
    view,
    pageTitle,
    // Os serviços só são pedidos quando o perfil confirma que a loja tem algum
    offersServices: data?.offers.services === true,
    isLoading: hasNoData && query.isPending,
    isNotFound,
    isError,
    errorMessage: isError ? getErrorMessage(error) : undefined,
    retry: () => void query.refetch(),
  };
}

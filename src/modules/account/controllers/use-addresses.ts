import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import { getErrorMessage, getErrorMessageWithRetry } from '@/shared/helpers/get-error-message';
import { ADDRESS_NOT_FOUND, hasApiErrorCode } from '@/shared/helpers/has-api-error-code';

import { useDeleteAddressMutation, useSetDefaultAddressMutation } from '../data/queries/use-address-mutations';
import { useAddressesQuery } from '../data/queries/use-addresses-query';
import { toAddressView, type AddressView } from '../service/account-formatters';
import {
  ADDRESS_DELETED_STATUS,
  ADDRESS_NOT_FOUND_NOTICE,
  DEFAULT_ADDRESS_CHANGED_STATUS,
  MAX_ADDRESSES,
} from '../service/account-texts';

// Lista de endereços: "Tornar padrão" e "Excluir" (com confirmação). O resultado é anunciado em role="status" e o
// foco vai para o h1 (o botão usado some quando a lista recarrega). A lista sempre recarrega depois de uma ação.
export function useAddresses() {
  const query = useAddressesQuery();
  const setDefault = useSetDefaultAddressMutation();
  const remove = useDeleteAddressMutation();
  const [toDelete, setToDelete] = useState<AddressView | null>(null);
  // Cartão com ação em andamento: os botões dele ficam desabilitados
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  // Dois cliques no mesmo lote: o ref bloqueia o segundo antes de o estado mudar
  const isBusyRef = useRef(false);

  const data = query.data;
  const addresses = data ? data.map(toAddressView) : null;

  // Região viva limpa antes de cada ação: a mesma frase anunciada de novo
  const begin = (id: string): boolean => {
    if (isBusyRef.current) return false;
    isBusyRef.current = true;
    setPendingId(id);
    setStatus(null);
    setError(null);
    return true;
  };

  const finish = (message: string | null, failure: unknown = null): void => {
    isBusyRef.current = false;
    const isNotFound = failure !== null && hasApiErrorCode(failure, ADDRESS_NOT_FOUND);
    flushSync(() => {
      setPendingId(null);
      setToDelete(null);
      if (failure === null || isNotFound) setStatus(isNotFound ? ADDRESS_NOT_FOUND_NOTICE : message);
      else setError(getErrorMessageWithRetry(failure));
    });
    // Sucesso ou endereço que já não existia: o botão usado vai sumir com a recarga, o foco vai para o título
    if (failure === null || isNotFound) titleRef.current?.focus();
  };

  const makeDefault = (address: AddressView): void => {
    if (!begin(address.id)) return;
    setDefault.mutateAsync(address.id).then(
      () => finish(DEFAULT_ADDRESS_CHANGED_STATUS),
      (failure: unknown) => finish(null, failure),
    );
  };

  const requestDelete = (address: AddressView): void => {
    // Uma ação por vez (os botões já ficam desabilitados enquanto outra está em andamento)
    if (isBusyRef.current) return;
    setError(null);
    setToDelete(address);
  };

  const cancelDelete = (): void => setToDelete(null);

  const confirmDelete = (): void => {
    if (!toDelete || !begin(toDelete.id)) return;
    remove.mutateAsync(toDelete.id).then(
      () => finish(ADDRESS_DELETED_STATUS),
      (failure: unknown) => finish(null, failure),
    );
  };

  return {
    addresses,
    isLoading: query.isPending,
    // Erro só sem dados: um refetch em segundo plano que falha mantém a lista na tela
    isError: query.isError && data === undefined,
    errorMessage: getErrorMessage(query.error),
    retry: () => void query.refetch(),
    canAdd: addresses !== null && addresses.length < MAX_ADDRESSES,
    pendingId,
    status,
    error,
    titleRef,
    makeDefault,
    toDelete,
    isDeleting: remove.isPending,
    requestDelete,
    cancelDelete,
    confirmDelete,
  };
}

import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import type { User } from '@/data/models/user';
import { missingRequirements, type AccountRequirement, type RequirementAction } from '@/shared/helpers/account-requirements';

import { meKeys } from './me-keys';
import { useMeQuery } from './use-me-query';

export type RevalidateOptions = {
  // Não busca se o /me já recebeu dado depois desse instante (e não está invalidado)
  unlessUpdatedAfter?: number;
};

function toMissing(action: RequirementAction, user: User): AccountRequirement[] {
  return missingRequirements(action, { isEmailVerified: user.isEmailVerified, petCount: user.petIds.length });
}

// Pendências da conta lidas do GET /me (e-mail verificado, pet_ids). Só leitor: o dono do /me é o layout do site.
export function useAccountRequirements(action: RequirementAction) {
  const me = useMeQuery({ isReader: true });
  const { refetch } = me;
  const queryClient = useQueryClient();

  // Força um GET novo (cancela o que está em voo): depois de um 403 e no "Recarregar dados"
  const refresh = useCallback(() => {
    void refetch();
  }, [refetch]);

  // Revalida ao abrir: junta-se a um GET em voo em vez de cancelar e repetir. Resolve quando o GET termina (ou na
  // hora, quando não precisa buscar); nunca rejeita.
  const revalidate = useCallback(
    async (options?: RevalidateOptions): Promise<void> => {
      if (options?.unlessUpdatedAfter !== undefined) {
        // Lido na hora da chamada: o render do observer pode ainda não ter commitado
        const state = queryClient.getQueryState(meKeys.detail());
        if (state?.status === 'success' && state.dataUpdatedAt > options.unlessUpdatedAfter && !state.isInvalidated) return;
      }
      await refetch({ cancelRefetch: false });
    },
    [refetch, queryClient],
  );

  // Pendências segundo o cache agora (null sem dado): lido depois de um revalidate, antes do próximo render
  const readMissingNow = useCallback((): AccountRequirement[] | null => {
    const user = queryClient.getQueryData<User>(meKeys.detail());
    return user ? toMissing(action, user) : null;
  }, [queryClient, action]);

  const { data } = me;
  return {
    missing: data ? toMissing(action, data) : [],
    hasData: data !== undefined,
    // Falhou sem nenhum dado: as linhas continuam usáveis, a tela avisa e oferece recarregar
    isUnavailable: me.isError && !data,
    error: me.error,
    dataUpdatedAt: data ? me.dataUpdatedAt : 0,
    refresh,
    revalidate,
    readMissingNow,
  };
}

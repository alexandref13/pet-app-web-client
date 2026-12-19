import { useMeQuery } from '@/data/queries/use-me-query';
import { getErrorMessage } from '@/shared/helpers/get-error-message';

import { toAccountSummaryView, toAccountView, type AccountSummaryView, type AccountView } from '../service/account-formatters';

// Página "Conta": dona do /me (refaz ao voltar para a aba depois de FRESHNESS.identity)
export function useAccount() {
  const me = useMeQuery();
  const user = me.data;
  const view: AccountView | null = user ? toAccountView(user) : null;

  return {
    // /me carregado (formulários pré-preenchidos com ele)
    user: user ?? null,
    view,
    isLoading: me.isPending,
    // Erro só sem dados: um refetch em segundo plano que falha mantém a conta na tela
    isError: me.isError && user === undefined,
    errorMessage: getErrorMessage(me.error),
    retry: () => void me.refetch(),
  };
}

// Cartão do menu lateral (≥ 1024): só lê o /me (a página aberta é a dona)
export function useAccountSummary(): AccountSummaryView | null {
  const me = useMeQuery({ isReader: true });
  return me.data ? toAccountSummaryView(me.data) : null;
}

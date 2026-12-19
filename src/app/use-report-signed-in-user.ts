import { useEffect } from 'react';

import { useMeQuery } from '@/data/queries/use-me-query';
import { errorReporter } from '@/shared/error-reporter/error-reporter';
import { selectIsAuthenticated, useSessionStore } from '@/store/use-session-store';

// Só o UUID da conta vai ao monitoramento (nunca nome, e-mail ou telefone). Leitor do /me (as páginas são as donas):
// com sessão, busca o /me uma vez se ninguém buscou ainda; o visitante nunca pede nada. Ao sair (ou trocar de conta)
// a limpeza do efeito tira o usuário.
export function useReportSignedInUser(): void {
  const isAuthenticated = useSessionStore(selectIsAuthenticated);
  const me = useMeQuery({ isReader: true, enabled: isAuthenticated });
  const userId = isAuthenticated ? (me.data?.id ?? null) : null;

  useEffect(() => {
    if (userId === null) return;
    errorReporter.setUser(userId);
    return () => errorReporter.setUser(null);
  }, [userId]);
}

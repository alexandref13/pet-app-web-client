import { useEffect, useState } from 'react';

import { useMeQuery } from '@/data/queries/use-me-query';
import { getErrorMessage } from '@/shared/helpers/get-error-message';
import { SESSION_END_MESSAGES } from '@/shared/helpers/session-end-messages';
import { selectIsAuthenticated, useSessionStore } from '@/store/use-session-store';

// Primeiro nome para a saudação ("Ana Souza" → "Ana")
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? '';
}

// Aviso de fim de sessão (ex.: "Sessão expirada") mostrado uma vez no Início do visitante: o motivo sai da store
// assim que é lido e o texto fica só nesta montagem do Início (some ao entrar de novo)
function useSessionEndNotice(isAuthenticated: boolean): string | null {
  const endReason = useSessionStore((state) => state.endReason);
  const [notice, setNotice] = useState<string | null>(null);
  const nextNotice = endReason ? SESSION_END_MESSAGES[endReason] : null;
  // Ajuste de estado durante o render (sem efeito): o Início já montado também recebe o aviso
  if (nextNotice && nextNotice !== notice) setNotice(nextNotice);
  if (isAuthenticated && notice !== null) setNotice(null);
  useEffect(() => {
    if (endReason) useSessionStore.getState().dismissEndReason();
  }, [endReason]);
  return isAuthenticated ? null : notice;
}

// Início (provisório): saudação e aviso de e-mail não confirmado; visitante vê o convite para entrar e nenhum /me
// é pedido. Vitrine de lojas e próximos agendamentos entram com as tasks de explorar e agenda.
export function useHome() {
  const isAuthenticated = useSessionStore(selectIsAuthenticated);
  const me = useMeQuery({ enabled: isAuthenticated });
  const sessionEndNotice = useSessionEndNotice(isAuthenticated);
  const user = isAuthenticated ? me.data : undefined;
  return {
    isGuest: !isAuthenticated,
    sessionEndNotice,
    // Query desligada fica 'pending': para o visitante não há carregamento
    isLoading: isAuthenticated && me.isPending,
    isError: isAuthenticated && me.isError && !me.data,
    errorMessage: getErrorMessage(me.error),
    retry: () => void me.refetch(),
    greetingName: user ? firstName(user.name) : '',
    isEmailVerified: user?.isEmailVerified ?? true,
  };
}

import { useEffect, useState } from 'react';

import { useMeQuery } from '@/data/queries/use-me-query';
import { getErrorMessage } from '@/shared/helpers/get-error-message';
import { SESSION_END_MESSAGES } from '@/shared/helpers/session-end-messages';
import { nameInitials } from '@/shared/utils/initials';
import { selectIsAuthenticated, useSessionStore } from '@/store/use-session-store';

import { greetingFor } from '../service/home-copy';

// Primeiro nome para a saudação ("Ana Souza" → "Ana")
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? '';
}

export type HomeAvatar = { photoUrl: string | null; initials: string };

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

// Faixa do Início (WC-012): saudação com nome e foto, aviso de e-mail não confirmado; o /me não bloqueia a página
// (enquanto chega, "Olá!" sem foto e as seções seguem). Visitante: nenhum /me, "Olá!" e o aviso de sessão expirada.
export function useHome() {
  const isAuthenticated = useSessionStore(selectIsAuthenticated);
  const me = useMeQuery({ enabled: isAuthenticated });
  const sessionEndNotice = useSessionEndNotice(isAuthenticated);
  const user = isAuthenticated ? me.data : undefined;
  const avatar: HomeAvatar | null = user ? { photoUrl: user.photoUrl, initials: nameInitials(user.name) } : null;
  return {
    isGuest: !isAuthenticated,
    sessionEndNotice,
    greeting: greetingFor(user ? firstName(user.name) : ''),
    avatar,
    // Erro só sem dados: uma recarga que falha mantém a saudação
    isError: isAuthenticated && me.isError && !me.data,
    errorMessage: getErrorMessage(me.error),
    // Só o /me (as seções têm o próprio "Tentar novamente")
    retry: () => void me.refetch(),
    isEmailVerified: user?.isEmailVerified ?? true,
  };
}

import { useCallback, useState } from 'react';
import { useLocation } from 'react-router';

import type { LoginPromptReason } from '@/shared/helpers/login-prompt';
import { selectIsAuthenticated, useSessionStore } from '@/store/use-session-store';

import type { LoginPromptDialogProps } from './LoginPromptDialog';
import { paths } from './paths';
import { toReturnPath, type ReturnPathState } from './return-path';

// Portão das ações que pedem conta (agendar, cadastrar pet…): com sessão roda a ação; visitante abre o convite
// (folha < 768, diálogo ≥ 768). A página renderiza <LoginPromptDialog {...dialogProps} />. A ação bloqueada não é
// retomada depois de entrar: o usuário volta à página de origem (MOB-033 A2).
export function useAccountGate() {
  const isAuthenticated = useSessionStore(selectIsAuthenticated);
  const location = useLocation();
  const [reason, setReason] = useState<LoginPromptReason | null>(null);

  const requireAccount = useCallback((nextReason: LoginPromptReason, action: () => void) => {
    // Lido na hora do clique: a sessão pode ter mudado em outra aba desde o último render
    if (selectIsAuthenticated(useSessionStore.getState())) {
      action();
      return;
    }
    setReason(nextReason);
  }, []);

  const state: ReturnPathState = { from: toReturnPath(location) };
  const dialogProps: LoginPromptDialogProps = {
    // Entrou em outra aba com o convite aberto: ele some
    isOpen: reason !== null && !isAuthenticated,
    reason: reason ?? 'home',
    onClose: () => setReason(null),
    loginLink: { to: paths.login, state },
    registerLink: { to: paths.register, state },
  };

  return { isGuest: !isAuthenticated, requireAccount, dialogProps };
}

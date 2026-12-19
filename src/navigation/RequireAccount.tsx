import type { ReactNode } from 'react';
import { useLocation } from 'react-router';

import { LoginPrompt } from '@/shared/components/LoginPrompt/LoginPrompt';
import { Page } from '@/shared/components/Page/Page';
import type { LoginPromptReason } from '@/shared/helpers/login-prompt';
import { selectIsAuthenticated, useSessionStore } from '@/store/use-session-store';

import { paths } from './paths';
import { toReturnPath, type ReturnPathState } from './return-path';

type RequireAccountProps = {
  // h1 da página, mantido para o visitante (Agenda, Meus pets, Conta…)
  title: string;
  reason: LoginPromptReason;
  children: ReactNode;
};

// Página da conta: com sessão, o conteúdo; visitante vê o convite no lugar (nada do conteúdo monta, então nenhuma
// query privada roda). Entrar e Criar conta levam a página atual como origem.
export function RequireAccount({ title, reason, children }: RequireAccountProps) {
  const isAuthenticated = useSessionStore(selectIsAuthenticated);
  const location = useLocation();
  if (isAuthenticated) return children;

  const state: ReturnPathState = { from: toReturnPath(location) };
  return (
    <Page title={title}>
      <LoginPrompt
        reason={reason}
        loginLink={{ to: paths.login, state }}
        registerLink={{ to: paths.register, state }}
      />
    </Page>
  );
}

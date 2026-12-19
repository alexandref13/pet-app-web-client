import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router';

import { useEmailVerificationPromptStore } from '@/store/use-email-verification-prompt-store';

import { paths } from './paths';
import type { RequirementsResume } from './requirements-return';
import { readReturnPath } from './return-path';

// returnTo: página de origem (já validada) para "Agora não" e "Continuar" de Confirmar e-mail. resume: aberta por
// uma linha do checklist de pendências (WC-006); a volta reabre o checklist na origem
export type VerifyEmailLocationState = { codeJustSent?: boolean; returnTo?: string; resume?: RequirementsResume };

// Quem acabou de entrar numa página só de visitante (Entrar, Criar conta, Esqueci a senha) cai aqui, no lugar dela.
// Logo após o cadastro vai para "Confirmar e-mail" com o código recém-enviado; senão volta à página de origem
// (estado { from } validado) ou ao Início. O destino é decidido uma vez, ao montar: limpar o pedido re-renderiza
// este componente antes de a rota trocar.
export function AfterSignInRedirect() {
  const location = useLocation();
  const [decision] = useState(() => ({
    shouldVerifyEmail: useEmailVerificationPromptStore.getState().isPending,
    returnTo: readReturnPath(location.state),
  }));
  useEffect(() => {
    if (decision.shouldVerifyEmail) useEmailVerificationPromptStore.getState().clear();
  }, [decision]);
  if (decision.shouldVerifyEmail) {
    const state: VerifyEmailLocationState = { codeJustSent: true, ...(decision.returnTo ? { returnTo: decision.returnTo } : {}) };
    return <Navigate to={paths.verifyEmail} state={state} replace />;
  }
  return <Navigate to={decision.returnTo ?? paths.home} replace />;
}

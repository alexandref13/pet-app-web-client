import { useEffect, useState } from 'react';
import { Navigate } from 'react-router';

import { useEmailVerificationPromptStore } from '@/store/use-email-verification-prompt-store';

import { paths } from './paths';

export type VerifyEmailLocationState = { codeJustSent?: boolean };

// Rota "*" da área logada: quem acabou de entrar cai aqui (a URL pública, ex. /entrar, não existe mais).
// Logo após o cadastro vai para "Confirmar e-mail" com o código recém-enviado; senão, para o Início.
// O destino é decidido uma vez, ao montar: limpar o pedido re-renderiza este componente antes de a rota trocar.
export function AfterSignInRedirect() {
  const [shouldVerifyEmail] = useState(() => useEmailVerificationPromptStore.getState().isPending);
  useEffect(() => {
    if (shouldVerifyEmail) useEmailVerificationPromptStore.getState().clear();
  }, [shouldVerifyEmail]);
  if (shouldVerifyEmail) {
    const state: VerifyEmailLocationState = { codeJustSent: true };
    return <Navigate to={paths.verifyEmail} state={state} replace />;
  }
  return <Navigate to={paths.home} replace />;
}

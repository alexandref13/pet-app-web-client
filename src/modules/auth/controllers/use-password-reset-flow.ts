import { useCallback, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router';

import type { ResetGrant } from '../data/models/password-reset';

// Concessão da etapa "nova senha": vive só no estado React do fluxo (morre quando o fluxo desmonta).
// Nunca vai para o estado de navegação: o navegador guarda history.state entre recarregamentos.
export type PasswordResetGrant = ResetGrant & { email: string };

export type PasswordResetFlowContext = {
  grant: PasswordResetGrant | null;
  setGrant: (grant: PasswordResetGrant) => void;
  clearGrant: () => void;
};

// Dono do estado: a rota-mãe do fluxo (PasswordResetFlow) passa o valor pelo <Outlet context>
export function usePasswordResetFlowState(): PasswordResetFlowContext {
  const [grant, setGrantState] = useState<PasswordResetGrant | null>(null);
  const setGrant = useCallback((next: PasswordResetGrant) => setGrantState(next), []);
  const clearGrant = useCallback(() => setGrantState(null), []);
  return useMemo(() => ({ grant, setGrant, clearGrant }), [grant, setGrant, clearGrant]);
}

// Leitor tipado do contexto, para as etapas filhas
export function usePasswordResetFlow(): PasswordResetFlowContext {
  return useOutletContext<PasswordResetFlowContext>();
}

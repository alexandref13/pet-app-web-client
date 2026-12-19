import { Outlet } from 'react-router';

import { usePasswordResetFlowState } from '../../../controllers/use-password-reset-flow';

// Rota-mãe de "Recuperar senha" (sem marcação própria): guarda a concessão da etapa "nova senha" em memória e a
// entrega às etapas pelo contexto do Outlet. Sair do fluxo desmonta esta rota e o reset_token some com ela.
export function PasswordResetFlow() {
  const context = usePasswordResetFlowState();
  return <Outlet context={context} />;
}

import { useMemo, useRef, useState, type RefObject } from 'react';

import { useSignOutMutation } from '@/data/queries/use-sign-out-mutation';
import { MAIN_CONTENT_ID } from '@/navigation/main-content';

// "Sair" da Conta (menu lateral ≥ 1024 e lista do celular): mesma confirmação do cabeçalho. Um diálogo só, no layout.
export function useAccountSignOut() {
  const signOut = useSignOutMutation();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const isSigningOutRef = useRef(false);

  // Depois de sair, a Conta inteira some (o botão que abriu o diálogo junto): o foco vai para o <main> do site, que
  // continua montado. Cancelar devolve o foco a quem abriu (alvo null = padrão do ConfirmDialog).
  const focusAfterCloseRef = useMemo<RefObject<HTMLElement | null>>(
    () => ({
      get current() {
        return isSigningOutRef.current ? document.getElementById(MAIN_CONTENT_ID) : null;
      },
    }),
    [],
  );

  return {
    isConfirmOpen,
    isSigningOut: signOut.isPending,
    focusAfterCloseRef,
    requestSignOut: () => setIsConfirmOpen(true),
    cancel: () => setIsConfirmOpen(false),
    confirm: () => {
      isSigningOutRef.current = true;
      signOut.mutate(null);
    },
  };
}

export type AccountSignOutController = ReturnType<typeof useAccountSignOut>;

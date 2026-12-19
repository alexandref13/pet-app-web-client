import { useState, type RefObject } from 'react';

import { useSignOutMutation } from '@/data/queries/use-sign-out-mutation';
import { Button } from '@/shared/components/Button/Button';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog/ConfirmDialog';
import { LogOutIcon } from '@/shared/components/Icon/icons';
import { SIGN_OUT_DESCRIPTION, SIGN_OUT_LABEL, SIGN_OUT_TITLE } from '@/shared/helpers/sign-out-copy';

import styles from './SiteHeader.module.css';

type SignOutActionProps = {
  // Foco depois de sair (o botão some com a sessão): o "Entrar" do visitante que toma o lugar
  focusAfterSignOutRef: RefObject<HTMLElement | null>;
};

// Sair com confirmação (só com sessão). Componente próprio: o estado do diálogo some junto com a sessão e não
// reabre se o visitante entrar em outra aba.
export function SignOutAction({ focusAfterSignOutRef }: SignOutActionProps) {
  const signOut = useSignOutMutation();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  return (
    <>
      <div className={styles.sessionAction}>
        <Button
          label={SIGN_OUT_LABEL}
          variant="quiet"
          icon={<LogOutIcon />}
          labelClassName={styles.signOutLabel}
          aria-haspopup="dialog"
          isLoading={signOut.isPending}
          onClick={() => setIsConfirmOpen(true)}
        />
      </div>
      <ConfirmDialog
        isOpen={isConfirmOpen}
        title={SIGN_OUT_TITLE}
        description={SIGN_OUT_DESCRIPTION}
        cancelLabel="Cancelar"
        confirmLabel={SIGN_OUT_LABEL}
        isConfirming={signOut.isPending}
        onCancel={() => setIsConfirmOpen(false)}
        onConfirm={() => signOut.mutate(null)}
        focusAfterCloseRef={focusAfterSignOutRef}
      />
    </>
  );
}

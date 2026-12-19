import { useId, useRef, type RefObject } from 'react';

import { Button } from '@/shared/components/Button/Button';
import { Dialog } from '@/shared/components/Dialog/Dialog';

import {
  CANCEL_CONFIRM,
  CANCEL_KEEP,
  CANCEL_MESSAGE,
  CANCEL_TITLE,
} from '../../../service/agenda-copy';

import styles from './CancelAppointmentDialog.module.css';

type CancelAppointmentDialogProps = {
  isOpen: boolean;
  isCancelling: boolean;
  onConfirm: () => void;
  onClose: () => void;
  // Quem recebe o foco ao fechar (a página decide pelo desfecho: h1 no sucesso, o botão Cancelar nos erros)
  focusAfterCloseRef: RefObject<HTMLElement | null>;
};

// Confirmação do cancelamento (MOB-034 → Dialog "sheet": folha inferior < 768, caixa centralizada ≥ 768). Foco
// inicial no "Voltar" (a ação segura); enquanto o pedido corre, o confirmar fica ocupado sem perder o foco e Esc
// não fecha
export function CancelAppointmentDialog({
  isOpen,
  isCancelling,
  onConfirm,
  onClose,
  focusAfterCloseRef,
}: CancelAppointmentDialogProps) {
  const messageId = useId();
  const keepRef = useRef<HTMLButtonElement>(null);

  return (
    <Dialog
      isOpen={isOpen}
      title={CANCEL_TITLE}
      variant="sheet"
      descriptionId={messageId}
      onClose={onClose}
      isCloseBlocked={isCancelling}
      initialFocusRef={keepRef}
      focusAfterCloseRef={focusAfterCloseRef}
    >
      <p id={messageId} className={styles.message}>
        {CANCEL_MESSAGE}
      </p>
      <div className={styles.actions}>
        <Button
          label={CANCEL_CONFIRM}
          variant="danger"
          aria-busy={isCancelling || undefined}
          aria-disabled={isCancelling || undefined}
          onClick={onConfirm}
        />
        <Button
          ref={keepRef}
          label={CANCEL_KEEP}
          variant="secondary"
          aria-disabled={isCancelling || undefined}
          onClick={onClose}
        />
      </div>
    </Dialog>
  );
}

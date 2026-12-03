import { useEffect, useId, useRef, type RefObject } from 'react';

import { Button } from '@/shared/components/Button/Button';

import styles from './ConfirmDialog.module.css';

type ConfirmDialogProps = {
  isOpen: boolean;
  title: string;
  description?: string;
  confirmLabel: string;
  cancelLabel?: string;
  confirmVariant?: 'primary' | 'danger';
  isConfirming?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  // Quem recebe o foco ao fechar (lido no momento do fechamento); sem valor, volta a quem abriu
  focusAfterCloseRef?: RefObject<HTMLElement | null>;
};

// Confirmação modal com <dialog> nativo: foco preso, Esc cancela, foco volta a quem abriu
export function ConfirmDialog({
  isOpen,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancelar',
  confirmVariant = 'primary',
  isConfirming = false,
  onConfirm,
  onCancel,
  focusAfterCloseRef,
}: ConfirmDialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  // Ref do ref: o efeito (só em isOpen) sempre enxerga o foco-alvo mais recente
  const focusAfterCloseRefRef = useRef(focusAfterCloseRef);
  useEffect(() => {
    focusAfterCloseRefRef.current = focusAfterCloseRef;
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !isOpen) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!dialog.open) dialog.showModal();
    // React não emite o atributo autofocus: o foco inicial é explícito, no botão seguro
    cancelRef.current?.focus();
    return () => {
      if (dialog.open) dialog.close();
      const target = focusAfterCloseRefRef.current?.current;
      if (target?.isConnected) target.focus();
      else if (opener?.isConnected) opener.focus();
    };
  }, [isOpen]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
      // Fechado pelo navegador (ex.: CloseWatcher) sem passar pelo cancel: avisa o pai
      onClose={() => {
        if (isOpen) onCancel();
      }}
    >
      <h2 id={titleId} className={styles.title}>
        {title}
      </h2>
      {description ? (
        <p id={descriptionId} className={styles.description}>
          {description}
        </p>
      ) : null}
      <div className={styles.actions}>
        <Button ref={cancelRef} label={cancelLabel} variant="secondary" onClick={onCancel} />
        <Button label={confirmLabel} variant={confirmVariant} isLoading={isConfirming} onClick={onConfirm} />
      </div>
    </dialog>
  );
}

import { useEffect, useId, useRef, type ReactNode, type RefObject } from 'react';

import styles from './Dialog.module.css';

type DialogProps = {
  // id do <dialog> (aria-controls do botão que o abre)
  id?: string;
  isOpen: boolean;
  title: string;
  // 'drawer': painel lateral de altura total, ancorado ao fim da linha; 'sheet': folha inferior < 768 que vira a
  // caixa centralizada ≥ 768 (design v1 BottomSheet → Dialog); padrão: caixa centralizada
  variant?: 'center' | 'drawer' | 'sheet';
  // id do texto que descreve o diálogo (aria-describedby), ex.: a mensagem lida junto com o título ao abrir
  descriptionId?: string;
  onClose: () => void;
  // h2 do título; quando informado vira alvo de foco (tabIndex -1), ex.: vista de sucesso
  titleRef?: RefObject<HTMLHeadingElement | null>;
  // Classe extra do h2 (ex.: espaço para um botão de fechar posicionado no canto)
  titleClassName?: string;
  // Ocupado (enviando): Esc não fecha
  isCloseBlocked?: boolean;
  // Clique no fundo escurecido (fora da caixa) fecha; padrão: não (só Esc e os botões do conteúdo)
  closeOnBackdropClick?: boolean;
  // Foco inicial ao abrir
  initialFocusRef?: RefObject<HTMLElement | null>;
  // Alternativa ao ref quando o campo é do React Hook Form (ex.: setFocus); roda depois do showModal
  onOpened?: () => void;
  // Foco ao fechar (lido no fechamento); sem valor, volta a quem abriu
  focusAfterCloseRef?: RefObject<HTMLElement | null>;
  children: ReactNode;
};

const DIALOG_VARIANT_CLASS = {
  center: styles.dialog,
  drawer: `${styles.dialog} ${styles.drawer}`,
  sheet: styles.sheet,
} as const;

// Diálogo modal genérico (<dialog> nativo + showModal): foco preso, Esc fecha, foco volta
export function Dialog({
  id,
  isOpen,
  title,
  variant = 'center',
  descriptionId,
  onClose,
  titleRef,
  titleClassName,
  isCloseBlocked = false,
  closeOnBackdropClick = false,
  initialFocusRef,
  onOpened,
  focusAfterCloseRef,
  children,
}: DialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  // Último elemento focado dentro do diálogo: o showModal forçado devolve o foco a ele
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const initialFocusRefRef = useRef(initialFocusRef);
  const onOpenedRef = useRef(onOpened);
  const focusAfterCloseRefRef = useRef(focusAfterCloseRef);
  useEffect(() => {
    initialFocusRefRef.current = initialFocusRef;
    onOpenedRef.current = onOpened;
    focusAfterCloseRefRef.current = focusAfterCloseRef;
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !isOpen) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!dialog.open) dialog.showModal();
    initialFocusRefRef.current?.current?.focus();
    onOpenedRef.current?.();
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
      id={id}
      className={DIALOG_VARIANT_CLASS[variant]}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onFocus={(event) => {
        lastFocusedRef.current = event.target instanceof HTMLElement ? event.target : null;
      }}
      onClick={(event) => {
        // O fundo escurecido entrega o clique ao próprio <dialog>; o preenchimento (padding) também, por isso a conferência da caixa
        if (!closeOnBackdropClick || isCloseBlocked || event.target !== event.currentTarget) return;
        const box = event.currentTarget.getBoundingClientRect();
        const isOutside =
          event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
        if (isOutside) onClose();
      }}
      onCancel={(event) => {
        // cancel/close de um <dialog> aninhado sobe pela árvore do React: só vale o do próprio diálogo
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        if (!isCloseBlocked) onClose();
      }}
      onClose={(event) => {
        if (event.target !== event.currentTarget || !isOpen) return;
        // Evento 'close' assíncrono de um fechamento anterior (close() + showModal() no StrictMode ou ao trocar de
        // diálogo): o elemento já reabriu, então não é um fechamento de verdade
        if (dialogRef.current?.open) return;
        // Fechado pelo navegador (ex.: close watcher) enquanto ocupado: reabre para o DOM não divergir do estado
        if (isCloseBlocked) {
          dialogRef.current?.showModal();
          if (lastFocusedRef.current?.isConnected) lastFocusedRef.current.focus();
        } else {
          onClose();
        }
      }}
    >
      {/* Conteúdo só existe com o diálogo aberto: nada de cópia escondida no DOM (ex.: senha temporária) */}
      {isOpen ? (
        <>
          <h2
            id={titleId}
            ref={titleRef}
            tabIndex={titleRef ? -1 : undefined}
            className={titleClassName ? `${styles.title} ${titleClassName}` : styles.title}
          >
            {title}
          </h2>
          {children}
        </>
      ) : null}
    </dialog>
  );
}

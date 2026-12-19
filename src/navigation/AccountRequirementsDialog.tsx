import { useId, useRef, type MouseEvent, type RefObject } from 'react';

import { Button } from '@/shared/components/Button/Button';
import { Dialog } from '@/shared/components/Dialog/Dialog';
import { FormAlert } from '@/shared/components/FormAlert/FormAlert';
import { AlertTriangleIcon, CheckCircleIcon, CloseIcon, MailIcon, PawIcon } from '@/shared/components/Icon/icons';
import { RequirementRow } from '@/shared/components/RequirementRow/RequirementRow';
import type { AccountRequirement } from '@/shared/helpers/account-requirements';
import {
  CLOSE_LABEL,
  DISMISS_LABEL,
  RELOAD_LABEL,
  type RequirementRowView,
  type RequirementsChecklistView,
} from '@/shared/helpers/account-requirements-view';

import styles from './AccountRequirementsDialog.module.css';

// Link de uma linha: href da página que resolve o item; o clique simples é tratado pelo hook (leva o resume)
export type RequirementRowLink = {
  to: string;
  onClick: (event: MouseEvent<HTMLAnchorElement>) => void;
};

export type AccountRequirementsDialogProps = {
  isOpen: boolean;
  view: RequirementsChecklistView;
  canContinue: boolean;
  // Novo resumo quando a contagem de pendentes cai (região viva sempre montada)
  announcement: string;
  // Falha do /me sem dado: aviso + "Recarregar dados"; as linhas continuam usáveis
  refreshErrorMessage: string | null;
  onReload: () => void;
  onContinue: () => void;
  onDismiss: () => void;
  rowLinks: Readonly<Record<AccountRequirement, RequirementRowLink>>;
  focusAfterCloseRef?: RefObject<HTMLElement | null>;
};

const ROW_ICONS = {
  email: <MailIcon />,
  pet: <PawIcon />,
} as const satisfies Record<AccountRequirement, unknown>;

function rowIcon(row: RequirementRowView) {
  if (row.isDone) return <CheckCircleIcon />;
  return row.item ? ROW_ICONS[row.item] : <AlertTriangleIcon />;
}

// Checklist "Antes de continuar" (WC-006): folha inferior < 768, diálogo centralizado ≥ 768 (com o X). Todas as
// pendências juntas numa lista; o título h2 nomeia o diálogo e recebe o foco, o resumo o descreve. Ordem de Tab:
// linhas → primário → "Agora não" (→ X ≥ 768).
export function AccountRequirementsDialog({
  isOpen,
  view,
  canContinue,
  announcement,
  refreshErrorMessage,
  onReload,
  onContinue,
  onDismiss,
  rowLinks,
  focusAfterCloseRef,
}: AccountRequirementsDialogProps) {
  const summaryId = useId();
  const hintId = useId();
  const titleRef = useRef<HTMLHeadingElement>(null);

  return (
    <Dialog
      isOpen={isOpen}
      title={view.heading}
      variant="sheet"
      descriptionId={summaryId}
      onClose={onDismiss}
      titleRef={titleRef}
      titleClassName={styles.title}
      initialFocusRef={titleRef}
      focusAfterCloseRef={focusAfterCloseRef}
    >
      <div className={styles.content}>
        <p className={styles.subtitle}>{view.subtitle}</p>
        <p id={summaryId} className={styles.summary}>
          {view.summary}
        </p>
        <p role="status" className="visually-hidden">
          {announcement}
        </p>
        {refreshErrorMessage ? (
          <div className={styles.reload}>
            <FormAlert tone="error" message={refreshErrorMessage} />
            <Button label={RELOAD_LABEL} variant="secondary" onClick={onReload} />
          </div>
        ) : null}
        <ul className={styles.rows}>
          {view.rows.map((row) => (
            <RequirementRow
              key={row.id}
              title={row.title}
              description={row.description}
              statusLabel={row.statusLabel}
              tone={row.isDone ? 'done' : 'pending'}
              icon={rowIcon(row)}
              action={row.item && row.actionLabel ? { ...rowLinks[row.item], label: row.actionLabel } : undefined}
            />
          ))}
        </ul>
        {view.retryNote ? <p className={styles.note}>{view.retryNote}</p> : null}
        <div className={styles.actions}>
          {/* Indisponível sem sair da ordem de Tab: aria-disabled + a dica como descrição */}
          <Button
            label={view.primaryLabel}
            aria-disabled={canContinue ? undefined : true}
            aria-describedby={view.primaryHint ? hintId : undefined}
            onClick={() => {
              if (canContinue) onContinue();
            }}
          />
          {view.primaryHint ? (
            <span id={hintId} className="visually-hidden">
              {view.primaryHint}
            </span>
          ) : null}
          <Button label={DISMISS_LABEL} variant="quiet" onClick={onDismiss} />
        </div>
        <button type="button" className={styles.close} aria-label={CLOSE_LABEL} onClick={onDismiss}>
          <CloseIcon />
        </button>
      </div>
    </Dialog>
  );
}

import { useId, type ReactNode } from 'react';

import { ButtonLink, type ButtonLinkProps } from '@/shared/components/ButtonLink/ButtonLink';
import { StatusBadge } from '@/shared/components/StatusBadge/StatusBadge';

import styles from './RequirementRow.module.css';

export type RequirementRowAction = Omit<ButtonLinkProps, 'variant' | 'aria-describedby'>;

type RequirementRowProps = {
  title: string;
  description?: string | null;
  // Texto do status ("Pendente"/"Pronto"): o estado nunca vai só pela cor do quadrado
  statusLabel: string;
  tone: 'done' | 'pending';
  // Ícone decorativo do quadrado (aria-hidden)
  icon: ReactNode;
  // Link que resolve o item (ausente em linha pronta ou só do servidor)
  action?: RequirementRowAction;
};

// Linha de pendência (<li>): quadrado com ícone, título, descrição, status em texto e o link que resolve o item,
// descrito pelo título. < 768 o link quebra para baixo do texto; ≥ 768 fica à direita.
export function RequirementRow({ title, description, statusLabel, tone, icon, action }: RequirementRowProps) {
  const titleId = useId();
  return (
    <li className={styles.row}>
      <span className={`${styles.tile} ${styles[tone]}`} aria-hidden="true">
        {icon}
      </span>
      <div className={styles.text}>
        <p id={titleId} className={styles.title}>
          {title}
        </p>
        {description ? <p className={styles.description}>{description}</p> : null}
        <p className={styles.status}>
          <StatusBadge tone={tone === 'done' ? 'success' : 'warning'} label={statusLabel} />
        </p>
      </div>
      {action ? (
        <div className={styles.action}>
          <ButtonLink {...action} variant="quiet" aria-describedby={titleId} />
        </div>
      ) : null}
    </li>
  );
}

import type { ReactNode, Ref } from 'react';

import { Button } from '@/shared/components/Button/Button';

import styles from './EmptyState.module.css';

type EmptyStateProps = {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  // Ação livre (ex.: um link); quando informada, substitui o botão actionLabel/onAction
  action?: ReactNode;
  // Nível do título quando a página já tem um h2 acima (padrão h2)
  headingLevel?: 2 | 3 | 4 | 5;
  // Título como alvo de foco (tabIndex -1), ex.: quando o estado vazio substitui o conteúdo
  titleRef?: Ref<HTMLHeadingElement>;
  // Ícone decorativo no círculo laranja acima do título (aria-hidden; ex.: o ícone da aba)
  icon?: ReactNode;
};

// Design v1: o cartão tracejado de "11 Meus pets" (ícone em círculo de 52 px, título, descrição e ação)
export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  action,
  headingLevel = 2,
  titleRef,
  icon,
}: EmptyStateProps) {
  const Heading = `h${headingLevel}` as const;
  return (
    <div className={styles.container}>
      {icon ? (
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <Heading ref={titleRef} tabIndex={titleRef ? -1 : undefined} className={styles.title}>
        {title}
      </Heading>
      {description ? <p className={styles.description}>{description}</p> : null}
      {action ?? (actionLabel && onAction ? <Button label={actionLabel} onClick={onAction} /> : null)}
    </div>
  );
}

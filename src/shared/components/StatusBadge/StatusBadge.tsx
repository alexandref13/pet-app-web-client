import {
  AlertTriangleIcon,
  CheckCircleIcon,
  CircleIcon,
  InfoIcon,
  XCircleIcon,
} from '@/shared/components/Icon/icons';

import styles from './StatusBadge.module.css';

export type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

type StatusBadgeProps = {
  tone: StatusTone;
  label: string;
};

function StatusIcon({ tone }: { tone: StatusTone }) {
  switch (tone) {
    case 'success':
      return <CheckCircleIcon />;
    case 'warning':
      return <AlertTriangleIcon />;
    case 'danger':
      return <XCircleIcon />;
    case 'info':
      return <InfoIcon />;
    default:
      return <CircleIcon />;
  }
}

// Status nunca só por cor: ícone (decorativo) + o mesmo texto. Vai dentro do elemento existente (<p>, <td>).
export function StatusBadge({ tone, label }: StatusBadgeProps) {
  return (
    <span className={`${styles.badge} ${styles[tone]}`}>
      <StatusIcon tone={tone} />
      {label}
    </span>
  );
}

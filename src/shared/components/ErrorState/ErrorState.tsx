import { Button } from '@/shared/components/Button/Button';
import { AlertCircleIcon } from '@/shared/components/Icon/icons';

import styles from './ErrorState.module.css';

type ErrorStateProps = {
  message?: string;
  actionLabel?: string;
  onRetry?: () => void;
};

export function ErrorState({
  message = 'Não foi possível carregar. Tente novamente.',
  actionLabel = 'Tentar novamente',
  onRetry,
}: ErrorStateProps) {
  return (
    <div className={styles.container} role="alert">
      <span className={styles.icon} aria-hidden="true">
        <AlertCircleIcon />
      </span>
      <p className={styles.message}>{message}</p>
      {onRetry ? <Button label={actionLabel} variant="secondary" onClick={onRetry} /> : null}
    </div>
  );
}

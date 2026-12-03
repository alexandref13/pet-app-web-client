import { Button } from '@/shared/components/Button/Button';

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
      <p className={styles.message}>{message}</p>
      {onRetry ? <Button label={actionLabel} variant="secondary" onClick={onRetry} /> : null}
    </div>
  );
}

import styles from './Loading.module.css';

type LoadingProps = {
  label?: string;
};

export function Loading({ label = 'Carregando' }: LoadingProps) {
  return (
    <div className={styles.container} role="status" aria-live="polite">
      <span className={styles.spinner} aria-hidden="true" />
      <span className={styles.label}>{label}</span>
    </div>
  );
}

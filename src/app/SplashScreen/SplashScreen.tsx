import { ErrorState } from '@/shared/components/ErrorState/ErrorState';
import { Loading } from '@/shared/components/Loading/Loading';

import { useBootstrapSession } from '../use-bootstrap-session';

import styles from './SplashScreen.module.css';

// Tela de boot: restaura a sessão; só falha transitória (rede, 5xx) mostra erro com retry
export function SplashScreen() {
  const { isError, errorMessage, retry } = useBootstrapSession();
  return (
    <main className={styles.container}>
      {isError ? <ErrorState message={errorMessage} onRetry={retry} /> : <Loading label="Carregando sessão" />}
    </main>
  );
}

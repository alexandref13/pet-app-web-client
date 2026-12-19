import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router';

import { Loading } from '@/shared/components/Loading/Loading';
import { RouteErrorBoundary } from '@/shared/components/RouteErrorBoundary/RouteErrorBoundary';
import { selectIsAuthenticated, useSessionStore } from '@/store/use-session-store';

import { AfterSignInRedirect } from './AfterSignInRedirect';

import styles from './GuestOnly.module.css';

// Páginas só de visitante (Entrar, Criar conta, Esqueci a senha): com sessão, decide o destino no lugar da página.
// Fora do SiteLayout, então com Suspense e boundary próprios para a página lazy (Criar conta, WC-011); cada página
// tem o próprio <main> (AuthCard); o carregando e o erro de chunk ganham um.
export function GuestOnly() {
  const location = useLocation();
  const isAuthenticated = useSessionStore(selectIsAuthenticated);
  if (isAuthenticated) return <AfterSignInRedirect />;

  return (
    <RouteErrorBoundary
      resetKey={location.key}
      wrapFallback={(fallback) => <main className={styles.loading}>{fallback}</main>}
    >
      <Suspense
        fallback={
          <main className={styles.loading}>
            <Loading />
          </main>
        }
      >
        <Outlet />
      </Suspense>
    </RouteErrorBoundary>
  );
}

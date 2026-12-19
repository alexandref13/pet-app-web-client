import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router';

import { Loading } from '@/shared/components/Loading/Loading';
import { RouteErrorBoundary } from '@/shared/components/RouteErrorBoundary/RouteErrorBoundary';

import { MAIN_CONTENT_ID } from '../main-content';

import { SKIP_LINK_LABEL, TAB_BAR_LABEL } from './layout-texts';
import { SiteFooter } from './SiteFooter';
import { SiteHeader } from './SiteHeader';
import { SiteNav } from './SiteNav';

import styles from './SiteLayout.module.css';

// Casca da área logada (design v1), mobile-first: link de pular, cabeçalho, conteúdo, rodapé (≥ 768) e barra de
// abas (< 768). A ordem no DOM é a ordem de foco e de leitura: cabeçalho → main → rodapé / barra de abas. A barra
// de abas é sticky no pé da tela e precisa ser o último filho do layout (ocupa a própria altura no fim da página).
export function SiteLayout() {
  const location = useLocation();

  return (
    <div className={styles.layout}>
      <a className={styles.skipLink} href={`#${MAIN_CONTENT_ID}`}>
        {SKIP_LINK_LABEL}
      </a>
      <SiteHeader />
      <main id={MAIN_CONTENT_ID} className={styles.main} tabIndex={-1}>
        <RouteErrorBoundary resetKey={location.key}>
          <Suspense fallback={<Loading />}>
            <Outlet />
          </Suspense>
        </RouteErrorBoundary>
      </main>
      <SiteFooter />
      <SiteNav placement="tabs" label={TAB_BAR_LABEL} />
    </div>
  );
}

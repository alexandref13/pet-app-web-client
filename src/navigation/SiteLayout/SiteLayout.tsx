import { Suspense, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';

import { useUiPreferences } from '@/app/ui-preferences/use-ui-preferences';
import { useSignOutMutation } from '@/data/queries/use-sign-out-mutation';
import { Button } from '@/shared/components/Button/Button';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog/ConfirmDialog';
import { LogOutIcon, PawIcon } from '@/shared/components/Icon/icons';
import { Loading } from '@/shared/components/Loading/Loading';
import { RouteErrorBoundary } from '@/shared/components/RouteErrorBoundary/RouteErrorBoundary';
import { ThemeControl } from '@/shared/components/ThemeControl/ThemeControl';

import { paths } from '../paths';
import { useViewportBand } from '../use-viewport-band';

import {
  BRAND,
  HEADER_NAV_LABEL,
  SIGN_OUT_DESCRIPTION,
  SIGN_OUT_LABEL,
  SIGN_OUT_TITLE,
  SKIP_LINK_LABEL,
  TAB_BAR_LABEL,
} from './layout-texts';
import { SiteNav } from './SiteNav';

import styles from './SiteLayout.module.css';

const MAIN_CONTENT_ID = 'main-content';

// Casca da área logada: link de pular, cabeçalho (marca, links ≥ 768, tema e sair), conteúdo e barra de abas
// (< 768). Mobile-first: o CSS padrão é o do celular. Estilo provisório até o design ser validado.
export function SiteLayout() {
  const location = useLocation();
  const { theme } = useUiPreferences();
  const signOut = useSignOutMutation();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  // < 768: Tema e Sair só com ícone (o texto fica para leitor de tela), para caber em 320 px
  const actionLabelClass = useViewportBand() === 'narrow' ? 'visually-hidden' : undefined;

  return (
    <div className={styles.layout}>
      <a className={styles.skipLink} href={`#${MAIN_CONTENT_ID}`}>
        {SKIP_LINK_LABEL}
      </a>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link to={paths.home} className={styles.brand}>
            <span className={styles.brandIcon} aria-hidden="true">
              <PawIcon />
            </span>
            {BRAND}
          </Link>
          <SiteNav placement="header" label={HEADER_NAV_LABEL} />
          <div className={styles.actions}>
            <ThemeControl preference={theme.preference} onChange={theme.onChange} labelClassName={actionLabelClass} />
            <Button
              label={SIGN_OUT_LABEL}
              variant="quiet"
              icon={<LogOutIcon />}
              labelClassName={actionLabelClass}
              aria-haspopup="dialog"
              isLoading={signOut.isPending}
              onClick={() => setIsConfirmOpen(true)}
            />
          </div>
        </div>
      </header>
      <main id={MAIN_CONTENT_ID} className={styles.main} tabIndex={-1}>
        <RouteErrorBoundary resetKey={location.key}>
          <Suspense fallback={<Loading />}>
            <Outlet />
          </Suspense>
        </RouteErrorBoundary>
      </main>
      <SiteNav placement="tabs" label={TAB_BAR_LABEL} />
      <ConfirmDialog
        isOpen={isConfirmOpen}
        title={SIGN_OUT_TITLE}
        description={SIGN_OUT_DESCRIPTION}
        cancelLabel="Cancelar"
        confirmLabel={SIGN_OUT_LABEL}
        isConfirming={signOut.isPending}
        onCancel={() => setIsConfirmOpen(false)}
        onConfirm={() => signOut.mutate(null)}
      />
    </div>
  );
}

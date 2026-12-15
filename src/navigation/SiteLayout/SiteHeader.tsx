import { useState } from 'react';
import { Link } from 'react-router';

import { useSignOutMutation } from '@/data/queries/use-sign-out-mutation';
import { Button } from '@/shared/components/Button/Button';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog/ConfirmDialog';
import { LogOutIcon, SearchIcon } from '@/shared/components/Icon/icons';
import { Logo } from '@/shared/components/Logo/Logo';

import { paths } from '../paths';

import {
  HEADER_NAV_LABEL,
  SEARCH_LABEL,
  SIGN_OUT_DESCRIPTION,
  SIGN_OUT_LABEL,
  SIGN_OUT_TITLE,
} from './layout-texts';
import { SiteNav } from './SiteNav';

import styles from './SiteHeader.module.css';

// Cabeçalho do site (design v1 header()): marca → Início; links e pílula da Conta ≥ 768; busca ≥ 1024 (por enquanto
// um link para Explorar: a busca de verdade entra na WC-003); Sair com confirmação (só ícone < 1024).
export function SiteHeader() {
  const signOut = useSignOutMutation();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link to={paths.home} className={styles.home}>
          <Logo />
        </Link>
        <SiteNav
          placement="header"
          label={HEADER_NAV_LABEL}
          slot={
            <Link to={paths.explore} className={styles.search}>
              <SearchIcon />
              <span className={styles.searchLabel}>{SEARCH_LABEL}</span>
            </Link>
          }
        />
        <div className={styles.signOut}>
          <Button
            label={SIGN_OUT_LABEL}
            variant="quiet"
            icon={<LogOutIcon />}
            labelClassName={styles.signOutLabel}
            aria-haspopup="dialog"
            isLoading={signOut.isPending}
            onClick={() => setIsConfirmOpen(true)}
          />
        </div>
      </div>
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
    </header>
  );
}

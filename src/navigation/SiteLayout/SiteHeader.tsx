import { useRef } from 'react';
import { Link, useLocation } from 'react-router';

import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { SearchIcon } from '@/shared/components/Icon/icons';
import { Logo } from '@/shared/components/Logo/Logo';
import { selectIsAuthenticated, useSessionStore } from '@/store/use-session-store';

import { paths } from '../paths';
import { toReturnPath, type ReturnPathState } from '../return-path';

import { HEADER_NAV_LABEL, SEARCH_LABEL, SIGN_IN_LABEL } from './layout-texts';
import { SignOutAction } from './SignOutAction';
import { SiteNav } from './SiteNav';

import styles from './SiteHeader.module.css';

// Cabeçalho do site (design v1 header()): marca → Início; links e pílula da Conta ≥ 768; busca ≥ 1024 (por enquanto
// um link para Explorar: a busca de verdade entra na WC-003). Com sessão, Sair com confirmação (só ícone < 1024);
// visitante (WC-016), "Entrar" com texto em todas as larguras, levando a página atual como origem.
export function SiteHeader() {
  const isAuthenticated = useSessionStore(selectIsAuthenticated);
  const location = useLocation();
  const signInRef = useRef<HTMLAnchorElement>(null);
  const returnState: ReturnPathState = { from: toReturnPath(location) };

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
        {isAuthenticated ? (
          <SignOutAction focusAfterSignOutRef={signInRef} />
        ) : (
          <div className={styles.sessionAction}>
            <ButtonLink ref={signInRef} to={paths.login} state={returnState} label={SIGN_IN_LABEL} variant="primary" />
          </div>
        )}
      </div>
    </header>
  );
}

import { useId, useRef, type FormEvent } from 'react';
import { Link, useLocation, useMatch, useNavigate } from 'react-router';

import { MAX_SEARCH_LENGTH, toExploreSearch } from '@/modules/stores/service/explore-params';

import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { SearchIcon } from '@/shared/components/Icon/icons';
import { Logo } from '@/shared/components/Logo/Logo';
import { selectIsAuthenticated, useSessionStore } from '@/store/use-session-store';

import { paths } from '../paths';
import { toReturnPath, type ReturnPathState } from '../return-path';

import { HEADER_NAV_LABEL, SEARCH_LABEL, SEARCH_SUBMIT_LABEL, SIGN_IN_LABEL } from './layout-texts';
import { SignOutAction } from './SignOutAction';
import { SiteNav } from './SiteNav';

import styles from './SiteHeader.module.css';

const SEARCH_FIELD_NAME = 'busca';

// Busca do cabeçalho (≥ 1024; o CSS a esconde abaixo): Enter ou "Buscar" abrem Explorar com o termo (vazio → Explorar
// sem busca). Em Explorar não é renderizada: a página tem o próprio campo (um só campo de busca na tela).
function HeaderSearch() {
  const navigate = useNavigate();
  const inputId = useId();

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get(SEARCH_FIELD_NAME);
    const term = typeof value === 'string' ? value.trim().slice(0, MAX_SEARCH_LENGTH).trim() : '';
    void navigate({ pathname: paths.explore, search: toExploreSearch({ term, page: 1 }) });
  };

  return (
    <form role="search" aria-label={SEARCH_LABEL} className={styles.search} noValidate onSubmit={submit}>
      <label htmlFor={inputId} className="visually-hidden">
        {SEARCH_LABEL}
      </label>
      <input
        id={inputId}
        name={SEARCH_FIELD_NAME}
        type="search"
        enterKeyHint="search"
        maxLength={MAX_SEARCH_LENGTH}
        autoComplete="off"
        spellCheck={false}
        placeholder={SEARCH_LABEL}
        className={styles.searchInput}
      />
      <button type="submit" className={styles.searchSubmit} aria-label={SEARCH_SUBMIT_LABEL}>
        <SearchIcon />
      </button>
    </form>
  );
}

// Cabeçalho do site (design v1 header()): marca → Início; links e pílula da Conta ≥ 768; busca ≥ 1024 (WC-003: abre
// Explorar com o termo; fora de Explorar). Com sessão, Sair com confirmação (só ícone < 1024); visitante (WC-016),
// "Entrar" com texto em todas as larguras, levando a página atual como origem.
export function SiteHeader() {
  const isAuthenticated = useSessionStore(selectIsAuthenticated);
  const isExplore = useMatch(paths.explore) !== null;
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
          slot={isExplore ? null : <HeaderSearch />}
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

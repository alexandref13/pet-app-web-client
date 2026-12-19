import type { ComponentType } from 'react';
import { NavLink } from 'react-router';

import { LogOutIcon } from '@/shared/components/Icon/icons';
import { SIGN_OUT_LABEL } from '@/shared/helpers/sign-out-copy';

import styles from './AccountMenu.module.css';

export type AccountMenuLink = {
  label: string;
  to: string;
  icon: ComponentType;
  // true = ativo só na própria rota (Resumo); sem isso fica ativo também nas sub-rotas (Endereços → editar)
  end?: boolean;
};

type AccountMenuProps = {
  label: string;
  links: readonly AccountMenuLink[];
  onSignOut: () => void;
  isSigningOut: boolean;
};

// Menu lateral da conta (≥ 1024; o layout esconde abaixo disso). O item da página aberta tem aria-current="page"
// (NavLink). Sair abre a confirmação do layout.
export function AccountMenu({ label, links, onSignOut, isSigningOut }: AccountMenuProps) {
  return (
    <nav aria-label={label}>
      <ul className={styles.list}>
        {links.map(({ label: itemLabel, to, icon: Icon, end }) => (
          <li key={to}>
            <NavLink to={to} end={end} className={styles.item}>
              <span className={styles.icon} aria-hidden="true">
                <Icon />
              </span>
              {itemLabel}
            </NavLink>
          </li>
        ))}
        <li>
          <button
            type="button"
            className={`${styles.item} ${styles.signOut}`}
            aria-haspopup="dialog"
            aria-busy={isSigningOut || undefined}
            disabled={isSigningOut}
            onClick={onSignOut}
          >
            <span className={styles.icon} aria-hidden="true">
              <LogOutIcon />
            </span>
            {SIGN_OUT_LABEL}
          </button>
        </li>
      </ul>
    </nav>
  );
}

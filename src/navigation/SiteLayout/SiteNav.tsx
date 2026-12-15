import type { ReactNode } from 'react';
import { NavLink } from 'react-router';

import { paths } from '../paths';
import { navItems, type NavItem } from '../nav-items';

import { NAV_ICONS } from './nav-icons';

import styles from './SiteNav.module.css';

type SiteNavProps = {
  // 'header': links em linha no cabeçalho (≥ 768); 'tabs': barra de abas presa embaixo (< 768)
  placement: 'header' | 'tabs';
  label: string;
  // Só no cabeçalho: peça entre os links e a pílula da Conta (a busca ≥ 1024), na mesma ordem de foco da tela
  slot?: ReactNode;
};

function isAccount(item: NavItem): boolean {
  return item.to === paths.account;
}

function TabLink({ item }: { item: NavItem }) {
  return (
    <NavLink to={item.to} end={item.end} className={styles.tab}>
      <span className={styles.pill} aria-hidden="true">
        {NAV_ICONS[item.icon]}
      </span>
      <span>{item.label}</span>
    </NavLink>
  );
}

function HeaderLink({ item }: { item: NavItem }) {
  if (isAccount(item)) {
    // Pílula da conta (design v1 .account-btn): círculo com o ícone; o texto só aparece ≥ 1024, mas é sempre o nome
    return (
      <NavLink to={item.to} end={item.end} className={styles.account}>
        <span className={styles.avatar} aria-hidden="true">
          {NAV_ICONS[item.icon]}
        </span>
        <span className={styles.accountLabel}>{item.label}</span>
      </NavLink>
    );
  }
  return (
    <NavLink to={item.to} end={item.end} className={styles.link}>
      {item.label}
    </NavLink>
  );
}

// As mesmas 5 abas do app mobile. O CSS decide qual dos dois menus aparece; o outro fica display: none (fora da
// árvore de acessibilidade), então nunca há dois menus anunciados ao mesmo tempo. Ícones sempre decorativos.
export function SiteNav({ placement, label, slot }: SiteNavProps) {
  if (placement === 'tabs') {
    return (
      <nav aria-label={label} className={styles.tabs}>
        <ul className={styles.tabList}>
          {navItems.map((item) => (
            <li key={item.to} className={styles.tabItem}>
              <TabLink item={item} />
            </li>
          ))}
        </ul>
      </nav>
    );
  }

  const main = navItems.filter((item) => !isAccount(item));
  const account = navItems.filter(isAccount);
  return (
    <nav aria-label={label} className={styles.header}>
      <ul className={styles.links}>
        {main.map((item) => (
          <li key={item.to}>
            <HeaderLink item={item} />
          </li>
        ))}
      </ul>
      {slot}
      <ul className={styles.accountList}>
        {account.map((item) => (
          <li key={item.to}>
            <HeaderLink item={item} />
          </li>
        ))}
      </ul>
    </nav>
  );
}

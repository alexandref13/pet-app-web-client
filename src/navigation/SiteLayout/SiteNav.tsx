import { NavLink } from 'react-router';

import { navItems } from '../nav-items';

import { NAV_ICONS } from './nav-icons';

import styles from './SiteNav.module.css';

type SiteNavProps = {
  // 'header': links em linha no cabeçalho (≥ 768); 'tabs': barra de abas presa embaixo (< 768)
  placement: 'header' | 'tabs';
  label: string;
};

// As mesmas 5 abas do app mobile. O CSS decide qual das duas aparece; a outra fica display: none (fora da árvore de
// acessibilidade), então nunca há dois menus anunciados ao mesmo tempo.
export function SiteNav({ placement, label }: SiteNavProps) {
  return (
    <nav aria-label={label} className={placement === 'tabs' ? styles.tabs : styles.header}>
      <ul className={styles.list}>
        {navItems.map((item) => (
          <li key={item.to} className={styles.item}>
            <NavLink to={item.to} end={item.end} className={styles.link}>
              <span className={styles.icon} aria-hidden="true">
                {NAV_ICONS[item.icon]}
              </span>
              <span className={styles.label}>{item.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

import { Link } from 'react-router';

import { Logo } from '@/shared/components/Logo/Logo';

import { navItems } from '../nav-items';
import { paths } from '../paths';

import { copyrightText, FOOTER_ACCOUNT_TITLE, FOOTER_NAV_LABEL, FOOTER_TAGLINE } from './layout-texts';

import styles from './SiteFooter.module.css';

const FOOTER_TITLE_ID = 'site-footer-account';
// Só links com rota de verdade (Como funciona, Ajuda, Termos e lojas de app ficam de fora até existirem)
const FOOTER_PATHS: readonly string[] = [paths.agenda, paths.pets, paths.account];
const footerItems = navItems.filter((item) => FOOTER_PATHS.includes(item.to));

// Rodapé do site (design v1 FOOTER), só a partir de 768: marca, frase, links da conta e o ano
export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.grid}>
        <div className={styles.brand}>
          <Logo />
          <p className={styles.tagline}>{FOOTER_TAGLINE}</p>
        </div>
        <nav aria-label={FOOTER_NAV_LABEL} className={styles.column}>
          <p id={FOOTER_TITLE_ID} className={styles.columnTitle}>
            {FOOTER_ACCOUNT_TITLE}
          </p>
          <ul className={styles.list} aria-labelledby={FOOTER_TITLE_ID}>
            {footerItems.map((item) => (
              <li key={item.to}>
                <Link to={item.to} className={styles.link}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className={styles.bottom}>
        <p className={styles.copyright}>{copyrightText(new Date().getFullYear())}</p>
      </div>
    </footer>
  );
}

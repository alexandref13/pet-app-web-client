import { PawIcon } from '@/shared/components/Icon/icons';

import styles from './Logo.module.css';

export const BRAND_NAME = 'Pet App';

type LogoProps = {
  // 'onPrimary': sobre o painel laranja do login (marca em branco translúcido, texto branco)
  tone?: 'default' | 'onPrimary';
};

// Marca do site (pata + "Pet App"). Não é link: quem precisa de link envolve o Logo (o cabeçalho leva ao Início).
export function Logo({ tone = 'default' }: LogoProps) {
  return (
    <span className={`${styles.logo} ${tone === 'onPrimary' ? styles.onPrimary : ''}`}>
      <span className={styles.mark} aria-hidden="true">
        <PawIcon />
      </span>
      <span className={styles.name}>{BRAND_NAME}</span>
    </span>
  );
}

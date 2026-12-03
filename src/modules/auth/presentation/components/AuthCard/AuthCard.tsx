import type { ReactNode } from 'react';

import { Page } from '@/shared/components/Page/Page';

import styles from './AuthCard.module.css';

type AuthCardProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
};

// Cartão centralizado das páginas sem sessão (entrar, criar conta), com o <main> delas. Estilo provisório (neutro).
export function AuthCard({ title, subtitle, children, footer }: AuthCardProps) {
  return (
    <main className={styles.container}>
      <div className={styles.card}>
        <Page title={title}>
          {subtitle ? <p className={styles.subtitle}>{subtitle}</p> : null}
          {children}
          {footer ? <div className={styles.footer}>{footer}</div> : null}
        </Page>
      </div>
    </main>
  );
}

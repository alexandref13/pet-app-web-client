import type { ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router';

import { Logo, BRAND_NAME } from '@/shared/components/Logo/Logo';
import { useDocumentTitle } from '@/shared/components/Page/use-document-title';

import styles from './AuthCard.module.css';

export const AUTH_ART_HEADLINE = 'Banho e tosa sem complicação';
export const AUTH_ART_SUBTITLE =
  'Compare pet shops perto de você, escolha o horário e acompanhe tudo pelo site ou pelo app.';
const DIVIDER_LABEL = 'ou';

type AuthCardProps = {
  title: string;
  subtitle?: string;
  children: ReactNode;
  // Alternativa à ação do formulário (ex.: link para a outra página), depois do divisor "ou"
  footer?: ReactNode;
  // Texto visível acima da alternativa (ex.: "Ainda não tem conta?")
  footerLabel?: string;
  // Destino da marca (< 1024): com ele a marca vira link (ex.: o visitante volta ao Início sem o Voltar do navegador)
  homeTo?: LinkProps['to'];
};

// Layout das páginas sem sessão (design v1 · 01 Entrar), com o <main> delas. Coluna única < 1024 (marca, h1,
// subtítulo, formulário, "ou", alternativa); a partir de 1024 o painel laranja fica à esquerda pela ordem do grid,
// mas no DOM vem depois do formulário: o h1 é o primeiro título e o painel não tem nada focável nem título.
export function AuthCard({ title, subtitle, children, footer, footerLabel, homeTo }: AuthCardProps) {
  useDocumentTitle(title);

  return (
    <main className={styles.auth}>
      <div className={styles.formColumn}>
        <div className={homeTo ? `${styles.logo} ${styles.logoHome}` : styles.logo}>
          {homeTo ? (
            <Link to={homeTo} className={styles.home}>
              <Logo />
            </Link>
          ) : (
            <Logo />
          )}
        </div>
        <div className={styles.inner}>
          <div className={styles.intro}>
            <h1 id="page-title" className={styles.title}>
              {title}
            </h1>
            {subtitle ? <p className={styles.subtitle}>{subtitle}</p> : null}
          </div>
          {children}
          {footer ? (
            <>
              <p className={styles.divider}>{DIVIDER_LABEL}</p>
              <div className={styles.footer}>
                {footerLabel ? <p className={styles.footerLabel}>{footerLabel}</p> : null}
                {footer}
              </div>
            </>
          ) : null}
        </div>
      </div>
      <div className={styles.art}>
        <Logo tone="onPrimary" />
        <div className={styles.artText}>
          <p className={styles.artHeadline}>{AUTH_ART_HEADLINE}</p>
          <p className={styles.artSubtitle}>{AUTH_ART_SUBTITLE}</p>
        </div>
        <p className={styles.artCopyright}>
          © {new Date().getFullYear()} {BRAND_NAME}
        </p>
      </div>
    </main>
  );
}

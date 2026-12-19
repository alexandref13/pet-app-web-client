import type { ReactNode, Ref } from 'react';
import { Link, type LinkProps } from 'react-router';

import styles from './ButtonLink.module.css';

type ButtonLinkVariant = 'primary' | 'secondary' | 'quiet';

export type ButtonLinkProps = Omit<LinkProps, 'children' | 'className' | 'ref'> & {
  label: string;
  variant?: ButtonLinkVariant;
  // Ícone decorativo antes do texto (aria-hidden: o nome do link continua sendo o label)
  icon?: ReactNode;
  // Rótulo curto abaixo de 768 (ex.: "Novo"), com um complemento só para o leitor de tela (ex.: " pet"): o nome
  // acessível contém o texto visível (WCAG 2.5.3). A partir de 768 o label inteiro volta. O CSS tira o rótulo
  // inativo da árvore de acessibilidade (display: none).
  shortLabel?: string;
  shortLabelSuffix?: string;
  ref?: Ref<HTMLAnchorElement>;
};

// Navegação com cara de botão: continua sendo um link (<a href>), nunca button + navigate()
export function ButtonLink({ label, variant = 'primary', icon, shortLabel, shortLabelSuffix, ...rest }: ButtonLinkProps) {
  return (
    <Link {...rest} className={`${styles.link} ${styles[variant]}`}>
      {icon ? (
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
      ) : null}
      {shortLabel ? (
        <>
          <span className={styles.shortLabel}>
            {shortLabel}
            {shortLabelSuffix ? <span className={styles.shortLabelSuffix}>{shortLabelSuffix}</span> : null}
          </span>
          <span className={styles.longLabel}>{label}</span>
        </>
      ) : (
        label
      )}
    </Link>
  );
}

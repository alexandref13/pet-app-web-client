import type { Ref } from 'react';
import { Link, type LinkProps } from 'react-router';

import styles from './ButtonLink.module.css';

type ButtonLinkVariant = 'primary' | 'secondary' | 'quiet';

export type ButtonLinkProps = Omit<LinkProps, 'children' | 'className' | 'ref'> & {
  label: string;
  variant?: ButtonLinkVariant;
  ref?: Ref<HTMLAnchorElement>;
};

// Navegação com cara de botão: continua sendo um link (<a href>), nunca button + navigate()
export function ButtonLink({ label, variant = 'primary', ...rest }: ButtonLinkProps) {
  return (
    <Link {...rest} className={`${styles.link} ${styles[variant]}`}>
      {label}
    </Link>
  );
}

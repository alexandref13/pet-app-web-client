import { Link } from 'react-router';

import { CheckIcon } from '@/shared/components/Icon/icons';

import styles from './SegmentedNav.module.css';

export type SegmentedNavItem = { label: string; to: string; isCurrent: boolean };

type SegmentedNavProps = {
  // Nome do <nav> (ex.: "Agendamentos")
  label: string;
  items: readonly SegmentedNavItem[];
};

// Pílulas de navegação (mesmo visual do SegmentedField): cada opção é uma URL, então são links (nav + aria-current),
// não rádios nem abas ARIA. Seguir um link empilha uma entrada no histórico (Voltar volta à opção anterior) e o foco
// fica no link. As pílulas quebram linha em telas estreitas
export function SegmentedNav({ label, items }: SegmentedNavProps) {
  return (
    <nav aria-label={label}>
      <ul className={styles.list}>
        {items.map((item) => (
          <li key={item.to} className={styles.item}>
            <Link to={item.to} className={styles.link} aria-current={item.isCurrent ? 'page' : undefined}>
              {/* Atual não só pela cor: o visto aparece só na opção da página */}
              {item.isCurrent ? (
                <span className={styles.check} aria-hidden="true">
                  <CheckIcon />
                </span>
              ) : null}
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

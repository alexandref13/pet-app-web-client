import { useId, type MouseEvent, type ReactNode } from 'react';
import { Link } from 'react-router';

import { CalendarIcon, PawIcon, PlusIcon, SearchIcon } from '@/shared/components/Icon/icons';

import { SHORTCUTS_TITLE } from '../../../service/home-copy';
import type { HomeShortcut, HomeShortcutId } from '../../../service/home-shortcuts';
import { SectionHeading } from '../SectionHeading/SectionHeading';

import styles from './HomeShortcuts.module.css';

const SHORTCUT_ICONS: Record<HomeShortcutId, ReactNode> = {
  pets: <PawIcon />,
  petNew: <PlusIcon />,
  agenda: <CalendarIcon />,
  explore: <SearchIcon />,
};

type HomeShortcutsProps = {
  shortcuts: readonly HomeShortcut[];
  // A página decide o clique (o visitante recebe o convite de login nos atalhos da conta)
  onShortcutClick: (event: MouseEvent<HTMLAnchorElement>, shortcut: HomeShortcut) => void;
};

// Atalhos do Início (MOB-007): links com ícone decorativo, rótulo e descrição; 2 colunas no celular, 4 a partir de 768
export function HomeShortcuts({ shortcuts, onShortcutClick }: HomeShortcutsProps) {
  const titleId = useId();
  return (
    <section className={styles.section} aria-labelledby={titleId}>
      <SectionHeading id={titleId} title={SHORTCUTS_TITLE} />
      <ul className={styles.grid}>
        {shortcuts.map((shortcut) => (
          <li key={shortcut.id} className={styles.item}>
            <Link to={shortcut.to} className={styles.link} onClick={(event) => onShortcutClick(event, shortcut)}>
              <span className={styles.tile} aria-hidden="true">
                {SHORTCUT_ICONS[shortcut.id]}
              </span>
              <span className={styles.label}>{shortcut.label}</span>{' '}
              <span className={styles.description}>{shortcut.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

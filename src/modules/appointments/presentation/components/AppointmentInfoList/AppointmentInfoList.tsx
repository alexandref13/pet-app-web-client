import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { CalendarIcon, CashIcon, ChatIcon, ClockIcon, PawIcon, StoreIcon, UserIcon } from '@/shared/components/Icon/icons';

import type { AppointmentInfoRow, AppointmentInfoRowId } from '../../../service/appointment-formatters';

import styles from './AppointmentInfoList.module.css';

type AppointmentInfoListProps = {
  rows: readonly AppointmentInfoRow[];
  // Perfil da loja (caminho vindo da página): o nome da loja vira link
  storeTo: string;
};

type TileTone = 'primary' | 'warning' | 'info' | 'success';

const ROW_ICONS: Record<AppointmentInfoRowId, { icon: ReactNode; tone: TileTone }> = {
  service: { icon: <CalendarIcon />, tone: 'primary' },
  store: { icon: <StoreIcon />, tone: 'primary' },
  pet: { icon: <PawIcon />, tone: 'warning' },
  professional: { icon: <UserIcon />, tone: 'info' },
  duration: { icon: <ClockIcon />, tone: 'primary' },
  price: { icon: <CashIcon />, tone: 'success' },
  note: { icon: <ChatIcon />, tone: 'info' },
};

// Linhas do detalhe (design v1 frame 10: .li + .ico-tile): quadrado do ícone | rótulo em cima, valor embaixo
export function AppointmentInfoList({ rows, storeTo }: AppointmentInfoListProps) {
  return (
    <dl className={styles.list}>
      {rows.map((row) => (
        <div key={row.id} className={styles.row}>
          <span className={`${styles.tile} ${styles[ROW_ICONS[row.id].tone]}`} aria-hidden="true">
            {ROW_ICONS[row.id].icon}
          </span>
          <dt className={styles.label}>{row.label}</dt>
          <dd className={row.id === 'note' ? `${styles.value} ${styles.note}` : styles.value}>
            {row.id === 'store' ? (
              <Link to={storeTo} className={styles.link}>
                {row.value}
              </Link>
            ) : (
              row.value
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

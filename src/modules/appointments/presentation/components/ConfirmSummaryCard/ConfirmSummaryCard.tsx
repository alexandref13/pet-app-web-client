import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { CalendarIcon, PawIcon, SparkleIcon, UserIcon } from '@/shared/components/Icon/icons';

import type { ConfirmSummaryView } from '../../../service/appointment-formatters';
import {
  CHANGE_LABEL,
  CHANGE_LABEL_SUFFIX,
  PET_ROW_LABEL,
  PRICE_ROW_LABEL,
  PROFESSIONAL_ROW_LABEL,
  WHEN_LABEL,
} from '../../../service/booking-confirm-copy';

import styles from './ConfirmSummaryCard.module.css';

type ConfirmSummaryCardProps = {
  view: ConfirmSummaryView;
  // "Alterar": passo 1 com as escolhas mantidas (A5)
  changeTo: string;
};

type SummaryRowProps = { icon: ReactNode; tone: 'primary' | 'warning' | 'info'; label: string; value: string };

function SummaryRow({ icon, tone, label, value }: SummaryRowProps) {
  return (
    <div className={styles.row}>
      <span className={`${styles.tile} ${styles[tone]}`} aria-hidden="true">
        {icon}
      </span>
      <dt className={styles.label}>{label}</dt>
      <dd className={styles.value}>{value}</dd>
    </div>
  );
}

// Cartão do passo 3 (design v1 frame 07): serviço + "Alterar", quando, pet, profissional (sem linha quando a loja não
// tem a escolha) e o valor
export function ConfirmSummaryCard({ view, changeTo }: ConfirmSummaryCardProps) {
  return (
    <div className={styles.card}>
      <div className={styles.service}>
        <span className={`${styles.serviceTile}`} aria-hidden="true">
          <SparkleIcon />
        </span>
        <div className={styles.serviceText}>
          <h2 className={styles.serviceName}>{view.serviceName}</h2>
          <p className={styles.serviceDetail}>{view.serviceDetail}</p>
        </div>
        <Link to={changeTo} className={styles.change}>
          {CHANGE_LABEL} <span className="visually-hidden">{CHANGE_LABEL_SUFFIX}</span>
        </Link>
      </div>
      <dl className={styles.rows}>
        <SummaryRow icon={<CalendarIcon />} tone="primary" label={WHEN_LABEL} value={view.whenValue} />
        <SummaryRow icon={<PawIcon />} tone="warning" label={PET_ROW_LABEL} value={view.petValue} />
        {view.professionalValue ? (
          <SummaryRow icon={<UserIcon />} tone="info" label={PROFESSIONAL_ROW_LABEL} value={view.professionalValue} />
        ) : null}
        <div className={styles.total}>
          <dt>{PRICE_ROW_LABEL}</dt>
          <dd className={styles.price}>{view.priceLabel}</dd>
        </div>
      </dl>
    </div>
  );
}

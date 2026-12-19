import { Button } from '@/shared/components/Button/Button';
import { EmptyState } from '@/shared/components/EmptyState/EmptyState';
import { CalendarIcon } from '@/shared/components/Icon/icons';

import { BACK_TO_TIME_LABEL, CONFIRM_SOON_DESCRIPTION, CONFIRM_SOON_TITLE } from '../../../service/booking-copy';

import styles from './ConfirmPlaceholder.module.css';

export type ConfirmSummaryRow = { label: string; value: string };

type ConfirmPlaceholderProps = {
  rows: readonly ConfirmSummaryRow[];
  onBack: () => void;
};

// Passo 3 provisório (até a WC-017): o resumo do rascunho e "Em breve"
export function ConfirmPlaceholder({ rows, onBack }: ConfirmPlaceholderProps) {
  return (
    <div className={styles.step}>
      <dl className={styles.card}>
        {rows.map((row) => (
          <div key={row.label} className={styles.row}>
            <dt className={styles.label}>{row.label}</dt>
            <dd className={styles.value}>{row.value}</dd>
          </div>
        ))}
      </dl>
      <EmptyState icon={<CalendarIcon />} title={CONFIRM_SOON_TITLE} description={CONFIRM_SOON_DESCRIPTION} />
      <div>
        <Button variant="secondary" label={BACK_TO_TIME_LABEL} onClick={onBack} />
      </div>
    </div>
  );
}

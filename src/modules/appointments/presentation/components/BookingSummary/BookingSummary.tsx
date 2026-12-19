import type { ReactNode } from 'react';

import styles from './BookingSummary.module.css';

export type BookingSummaryRow = { label: string; value: string; isPending?: boolean };

type BookingSummaryProps = {
  title: string;
  rows: readonly BookingSummaryRow[];
  totalLabel: string;
  priceLabel: string;
  // Continuar (e Voltar no passo 2): os botões do desktop
  actions?: ReactNode;
};

// Cartão "Resumo" da coluna lateral (design v1 frames 05–06), só a partir de 1024 (abaixo, a barra de ação)
export function BookingSummary({ title, rows, totalLabel, priceLabel, actions }: BookingSummaryProps) {
  return (
    <aside className={styles.aside} aria-labelledby="booking-summary-title">
      <h2 id="booking-summary-title" className={styles.title}>
        {title}
      </h2>
      <dl className={styles.rows}>
        {rows.map((row) => (
          <div key={row.label} className={styles.row}>
            <dt className={styles.label}>{row.label}</dt>
            <dd className={row.isPending ? styles.pending : styles.value}>{row.value}</dd>
          </div>
        ))}
        <div className={`${styles.row} ${styles.total}`}>
          <dt>{totalLabel}</dt>
          <dd>{priceLabel}</dd>
        </div>
      </dl>
      {actions ? <div className={styles.actions}>{actions}</div> : null}
    </aside>
  );
}

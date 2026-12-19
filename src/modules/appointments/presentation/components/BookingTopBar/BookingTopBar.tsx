import { ChevronLeftIcon, CloseIcon } from '@/shared/components/Icon/icons';

import styles from './BookingTopBar.module.css';

type BookingTopBarProps = {
  title: string;
  // "Passo 1 de 3"
  stepLabel: string;
  backLabel: string;
  closeLabel: string;
  onBack: () => void;
  onClose: () => void;
};

// Barra do fluxo focado abaixo de 768 (design v1 .appbar): Voltar, "Agendar · Passo N de 3" e Sair, alvos de 44 px.
// A partir de 768 o cabeçalho do site volta e esta barra some.
export function BookingTopBar({ title, stepLabel, backLabel, closeLabel, onBack, onClose }: BookingTopBarProps) {
  return (
    <div className={styles.bar}>
      <button type="button" className={styles.iconButton} aria-label={backLabel} onClick={onBack}>
        <ChevronLeftIcon />
      </button>
      <p className={styles.title}>
        <span className={styles.name}>{title}</span>
        <span className="visually-hidden"> · </span>
        <span className={styles.step}>{stepLabel}</span>
      </p>
      <button type="button" className={styles.iconButton} aria-label={closeLabel} onClick={onClose}>
        <CloseIcon />
      </button>
    </div>
  );
}

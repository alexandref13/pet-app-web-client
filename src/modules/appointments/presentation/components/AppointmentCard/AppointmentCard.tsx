import { Link } from 'react-router';

import { StatusBadge } from '@/shared/components/StatusBadge/StatusBadge';

import type { AppointmentListItemView } from '../../../service/appointment-formatters';

import styles from './AppointmentCard.module.css';

type AppointmentCardProps = {
  appointment: AppointmentListItemView;
  // Detalhe do agendamento (caminho vindo da página)
  to: string;
};

// Cartão da Agenda (design v1 frame 09: .card + .store-row): bloco de data, "<Serviço> · <Pet>", "10:30 · <Loja>" e
// o selo do status. O título é o único link, esticado sobre o cartão; o nome dele começa pelo texto visível e ganha
// a data completa só para o leitor de tela
export function AppointmentCard({ appointment, to }: AppointmentCardProps) {
  return (
    <div className={styles.card}>
      <span className={styles.date} aria-hidden="true">
        <span className={styles.weekday}>{appointment.weekdayLabel}</span>
        <span className={styles.day}>{appointment.dayLabel}</span>
      </span>
      <div className={styles.body}>
        <div className={styles.text}>
          <h2 className={styles.title}>
            <Link to={to} className={styles.link}>
              {appointment.title}
              <span className="visually-hidden">{appointment.accessibleDateSuffix}</span>
            </Link>
          </h2>
          <p className={styles.meta}>{appointment.metaLabel}</p>
        </div>
        <p className={styles.badge}>
          <StatusBadge tone={appointment.statusTone} label={appointment.statusLabel} />
        </p>
      </div>
    </div>
  );
}

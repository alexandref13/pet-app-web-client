import { useEffect, useRef } from 'react';
import { useParams } from 'react-router';

import { paths } from '@/navigation/paths';
import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { EmptyState } from '@/shared/components/EmptyState/EmptyState';
import { ErrorState } from '@/shared/components/ErrorState/ErrorState';
import { CalendarIcon, CheckIcon, ClockIcon, SparkleIcon } from '@/shared/components/Icon/icons';
import { Loading } from '@/shared/components/Loading/Loading';
import { Page } from '@/shared/components/Page/Page';
import { useDocumentTitle } from '@/shared/components/Page/use-document-title';
import { StatusBadge } from '@/shared/components/StatusBadge/StatusBadge';

import { useBookingConfirmed } from '../../../controllers/use-booking-confirmed';
import type { ConfirmedAppointmentView } from '../../../service/appointment-formatters';
import {
  APPOINTMENT_LOADING_LABEL,
  APPOINTMENT_NOT_FOUND_MESSAGE,
  APPOINTMENT_PAGE_TITLE,
  BACK_HOME_LABEL,
  CONFIRMED_DESCRIPTION,
  CONFIRMED_TITLE,
  VIEW_AGENDA_LABEL,
  VIEW_IN_AGENDA_LABEL,
} from '../../../service/booking-confirm-copy';

import styles from './BookingConfirmedPage.module.css';

// /agenda/:appointmentId/confirmado (design v1 frame 08, A1): o agendamento já nasce "Agendado"
export function BookingConfirmedPage() {
  const { appointmentId = '' } = useParams();
  const confirmed = useBookingConfirmed(appointmentId);

  if (confirmed.status === 'ready' && confirmed.view) return <ConfirmedContent view={confirmed.view} />;

  let content;
  if (confirmed.status === 'loading') content = <Loading label={APPOINTMENT_LOADING_LABEL} />;
  else if (confirmed.status === 'notFound') {
    content = (
      <EmptyState
        icon={<CalendarIcon />}
        title={APPOINTMENT_NOT_FOUND_MESSAGE}
        action={<ButtonLink to={paths.agenda} label={VIEW_AGENDA_LABEL} />}
      />
    );
  } else content = <ErrorState message={confirmed.errorMessage} onRetry={confirmed.retry} />;
  return <Page title={APPOINTMENT_PAGE_TITLE}>{content}</Page>;
}

type ConfirmedContentProps = { view: ConfirmedAppointmentView };

function ConfirmedContent({ view }: ConfirmedContentProps) {
  useDocumentTitle(CONFIRMED_TITLE);
  const titleRef = useRef<HTMLHeadingElement>(null);
  // O botão Confirmar saiu da tela: o foco vai ao título em vez de cair no <body>
  useEffect(() => {
    titleRef.current?.focus();
  }, []);

  return (
    <section className={styles.page} aria-labelledby="booking-confirmed-title">
      <div className={styles.column}>
        <span className={styles.mark} aria-hidden="true">
          <CheckIcon />
        </span>
        <div className={styles.heading}>
          <h1 id="booking-confirmed-title" ref={titleRef} tabIndex={-1} className={styles.title}>
            {CONFIRMED_TITLE}
          </h1>
          <p className={styles.description}>{CONFIRMED_DESCRIPTION}</p>
        </div>
        <div className={styles.card}>
          <div className={styles.cardHead}>
            <span className={styles.tile} aria-hidden="true">
              <SparkleIcon />
            </span>
            <div className={styles.cardText}>
              <h2 className={styles.cardTitle}>{view.title}</h2>
              <p className={styles.cardSubtitle}>{view.subtitle}</p>
            </div>
            <p className={styles.badge}>
              <StatusBadge tone={view.statusTone} label={view.statusLabel} />
            </p>
          </div>
          <ul className={styles.facts}>
            <li className={styles.fact}>
              <CalendarIcon />
              {view.dateLabel}
            </li>
            <li className={styles.fact}>
              <ClockIcon />
              {view.timeLabel}
            </li>
            <li className={styles.fact}>{view.priceLabel}</li>
          </ul>
        </div>
        <div className={styles.actions}>
          <ButtonLink to={paths.agenda} label={VIEW_IN_AGENDA_LABEL} />
          <ButtonLink to={paths.home} variant="quiet" label={BACK_HOME_LABEL} />
        </div>
      </div>
    </section>
  );
}

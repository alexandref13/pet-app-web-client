import { useId } from 'react';

import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { EmptyState } from '@/shared/components/EmptyState/EmptyState';
import { ErrorState } from '@/shared/components/ErrorState/ErrorState';
import { CalendarIcon, ClockIcon, SparkleIcon } from '@/shared/components/Icon/icons';
import { Loading } from '@/shared/components/Loading/Loading';
import { StatusBadge } from '@/shared/components/StatusBadge/StatusBadge';

import type { NextAppointmentController } from '../../../controllers/use-next-appointment';
import {
  EXPLORE_STORES_LABEL,
  LOADING_NEXT_APPOINTMENT_LABEL,
  NEXT_APPOINTMENT_TITLE,
  NO_APPOINTMENT_DESCRIPTION,
  NO_APPOINTMENT_TITLE,
  VIEW_DETAILS_LABEL,
  VIEW_DETAILS_SUFFIX,
} from '../../../service/home-copy';
import { SectionHeading } from '../SectionHeading/SectionHeading';

import styles from './NextAppointmentCard.module.css';

type NextAppointmentCardProps = {
  state: NextAppointmentController;
  // Caminhos vindos da página (componentes não importam paths)
  getDetailsTo: (appointmentId: string) => string;
  exploreTo: string;
};

// "Próximo agendamento" do Início (design v1 · 02 .card.hl): selo, "<Serviço> · <Pet>", loja (e profissional), dia e
// hora de São Paulo, "Ver detalhes". Carregando, vazio e erro ficam no lugar do cartão, abaixo do título da seção.
export function NextAppointmentCard({ state, getDetailsTo, exploreTo }: NextAppointmentCardProps) {
  const titleId = useId();
  const { view } = state;

  let content;
  if (view) {
    content = (
      <div className={styles.card}>
        <div className={styles.head}>
          <span className={styles.tile} aria-hidden="true">
            <SparkleIcon />
          </span>
          <div className={styles.text}>
            <h3 className={styles.title}>{view.title}</h3>
            <p className={styles.subtitle}>{view.storeLine}</p>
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
        </ul>
        <div className={styles.action}>
          <ButtonLink
            to={getDetailsTo(view.id)}
            label={VIEW_DETAILS_LABEL}
            labelSuffix={VIEW_DETAILS_SUFFIX}
            variant="secondary"
          />
        </div>
      </div>
    );
  } else if (state.isError) {
    content = <ErrorState message={state.errorMessage} onRetry={state.retry} />;
  } else if (state.isEmpty) {
    content = (
      <EmptyState
        icon={<CalendarIcon />}
        title={NO_APPOINTMENT_TITLE}
        description={NO_APPOINTMENT_DESCRIPTION}
        headingLevel={3}
        action={<ButtonLink to={exploreTo} label={EXPLORE_STORES_LABEL} variant="secondary" />}
      />
    );
  } else {
    content = <Loading label={LOADING_NEXT_APPOINTMENT_LABEL} />;
  }

  return (
    <section className={styles.section} aria-labelledby={titleId}>
      <SectionHeading id={titleId} title={NEXT_APPOINTMENT_TITLE} />
      {content}
    </section>
  );
}

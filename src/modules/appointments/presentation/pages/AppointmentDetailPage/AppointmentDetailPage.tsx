import { useEffect, useRef } from 'react';
import { Link, useParams } from 'react-router';

import { agendaPath, paths, storeProfilePath } from '@/navigation/paths';
import { Button } from '@/shared/components/Button/Button';
import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { EmptyState } from '@/shared/components/EmptyState/EmptyState';
import { ErrorState } from '@/shared/components/ErrorState/ErrorState';
import { FormAlert } from '@/shared/components/FormAlert/FormAlert';
import { CalendarIcon, ChevronRightIcon } from '@/shared/components/Icon/icons';
import { Loading } from '@/shared/components/Loading/Loading';
import { Page } from '@/shared/components/Page/Page';
import { StatusBadge } from '@/shared/components/StatusBadge/StatusBadge';
import { isFocusLost } from '@/shared/helpers/is-focus-lost';

import { useAppointmentDetail } from '../../../controllers/use-appointment-detail';
import {
  APPOINTMENT_TITLE_FALLBACK,
  BREADCRUMB_AGENDA_LABEL,
  BREADCRUMB_LABEL,
  CANCEL_LABEL,
  LOADING_APPOINTMENT_LABEL,
  NOT_FOUND_MESSAGE,
  VIEW_AGENDA_LABEL,
} from '../../../service/agenda-copy';
import { AppointmentInfoList } from '../../components/AppointmentInfoList/AppointmentInfoList';
import { CancelAppointmentDialog } from '../../components/CancelAppointmentDialog/CancelAppointmentDialog';

import styles from './AppointmentDetailPage.module.css';

// /agenda/:appointmentId (design v1 frame 10, MOB-012/028/034): trilha, título com o status, cartão da data, linhas
// do agendamento e "Cancelar agendamento" (só agendado e futuro), com confirmação em folha
export function AppointmentDetailPage() {
  const { appointmentId = '' } = useParams();
  const detail = useAppointmentDetail({ appointmentId });
  const { view } = detail;
  const titleRef = useRef<HTMLHeadingElement>(null);
  const notFoundTitleRef = useRef<HTMLHeadingElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  // Alvo do foco quando a folha fecha (escolhido pelo desfecho antes de fechar)
  const focusAfterCloseRef = useRef<HTMLElement | null>(null);
  const couldCancelRef = useRef(false);

  // "Não encontrado" no lugar do conteúdo (ou do botão que sumiu): o foco vai para a mensagem, sem roubar foco
  useEffect(() => {
    if (detail.isNotFound && isFocusLost()) notFoundTitleRef.current?.focus();
  }, [detail.isNotFound]);

  // O Cancelar sumiu com o foco (o estado refeito depois de um 409 diz que não dá mais): o foco vai para o h1
  const { canCancel } = detail;
  useEffect(() => {
    if (canCancel) {
      couldCancelRef.current = true;
      return;
    }
    if (couldCancelRef.current && isFocusLost()) titleRef.current?.focus();
    couldCancelRef.current = false;
  }, [canCancel]);

  const openCancel = (): void => {
    focusAfterCloseRef.current = null;
    detail.openCancel();
  };

  const confirmCancel = async (): Promise<void> => {
    const outcome = await detail.confirmCancel();
    if (outcome === 'ignored') return;
    // Sucesso: o botão some e o foco vai ao h1. Erros: volta ao botão (no 409 ele pode sumir depois da recarga, e o
    // efeito acima leva o foco ao h1). Não encontrado: a tela troca e o efeito leva o foco à mensagem
    if (outcome === 'cancelled') focusAfterCloseRef.current = titleRef.current;
    else if (outcome === 'notFound') focusAfterCloseRef.current = null;
    else focusAfterCloseRef.current = cancelButtonRef.current;
    detail.finishCancel();
  };

  let content;
  if (detail.isNotFound) {
    content = (
      <EmptyState
        icon={<CalendarIcon />}
        title={NOT_FOUND_MESSAGE}
        titleRef={notFoundTitleRef}
        action={<ButtonLink to={paths.agenda} label={VIEW_AGENDA_LABEL} />}
      />
    );
  } else if (detail.isError) {
    content = <ErrorState message={detail.errorMessage} onRetry={detail.retry} />;
  } else if (!view) {
    content = <Loading label={LOADING_APPOINTMENT_LABEL} />;
  } else {
    const hasAside = detail.canCancel || detail.cancelError !== null;
    content = (
      <div className={styles.layout}>
        <div className={styles.main}>
          <div className={styles.highlight}>
            <p className={styles.date}>{view.dateLabel}</p>
            <p className={styles.time}>{view.timeLabel}</p>
          </div>
          <AppointmentInfoList rows={view.rows} storeTo={storeProfilePath(view.storeId)} />
        </div>
        {hasAside ? (
          <div className={styles.aside}>
            {detail.cancelError ? <FormAlert tone="error" message={detail.cancelError} /> : null}
            {detail.canCancel ? (
              <Button ref={cancelButtonRef} label={CANCEL_LABEL} variant="danger" onClick={openCancel} />
            ) : null}
          </div>
        ) : null}
      </div>
    );
  }

  const isReady = view !== null && !detail.isNotFound && !detail.isError;
  const breadcrumb =
    isReady && detail.tab ? (
      <nav aria-label={BREADCRUMB_LABEL}>
        <ol className={styles.crumbs}>
          <li className={styles.crumb}>
            <Link to={agendaPath(detail.tab)} className={styles.crumbLink}>
              {BREADCRUMB_AGENDA_LABEL}
            </Link>
            <ChevronRightIcon />
          </li>
          <li className={styles.crumb} aria-current="page">
            {view.breadcrumbLabel}
          </li>
        </ol>
      </nav>
    ) : null;

  return (
    <Page
      title={isReady ? view.title : APPOINTMENT_TITLE_FALLBACK}
      titleRef={titleRef}
      breadcrumb={breadcrumb}
      actionsPlacement="start"
      actions={
        isReady ? (
          <p className={styles.badge}>
            <StatusBadge tone={view.statusTone} label={view.statusLabel} />
          </p>
        ) : undefined
      }
    >
      <p role="status" className="visually-hidden">
        {detail.announcement}
      </p>
      {content}
      <CancelAppointmentDialog
        isOpen={detail.isDialogOpen && isReady}
        isCancelling={detail.isCancelling}
        onConfirm={() => void confirmCancel()}
        onClose={detail.closeCancel}
        focusAfterCloseRef={focusAfterCloseRef}
      />
    </Page>
  );
}

import { useEffect, useRef } from 'react';
import { useLocation, useSearchParams } from 'react-router';

import { agendaPath, appointmentDetailPath, paths } from '@/navigation/paths';
import { Button } from '@/shared/components/Button/Button';
import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { EmptyState } from '@/shared/components/EmptyState/EmptyState';
import { ErrorState } from '@/shared/components/ErrorState/ErrorState';
import { CalendarIcon, PlusIcon } from '@/shared/components/Icon/icons';
import { Loading } from '@/shared/components/Loading/Loading';
import { Page } from '@/shared/components/Page/Page';
import { SegmentedNav } from '@/shared/components/SegmentedNav/SegmentedNav';
import { isFocusLost } from '@/shared/helpers/is-focus-lost';

import { useAgenda } from '../../../controllers/use-agenda';
import {
  AGENDA_TABS_LABEL,
  AGENDA_TITLE,
  EXPLORE_STORES_LABEL,
  LOAD_MORE_APPOINTMENTS_LABEL,
  LOADING_APPOINTMENTS_LABEL,
  NEW_APPOINTMENT_LABEL,
  PAST_TAB_LABEL,
  RETRY_LABEL,
  UPCOMING_TAB_LABEL,
} from '../../../service/agenda-copy';
import { isSameSearch, parseAgendaTab } from '../../../service/agenda-tabs';
import { AppointmentCard } from '../../components/AppointmentCard/AppointmentCard';

import styles from './AgendaPage.module.css';

// /agenda (design v1 frame 09, MOB-012/028): "Próximos" | "Anteriores" na URL (?aba=anteriores), cartões em uma
// coluna e "Mostrar mais". A página é dona da URL; o controller só recebe a aba
export function AgendaPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const { scope, canonicalSearch } = parseAgendaTab(searchParams);

  // Valor desconhecido de aba (ou parâmetro a mais): troca a entrada pela forma canônica
  useEffect(() => {
    if (!isSameSearch(canonicalSearch, location.search)) setSearchParams(canonicalSearch, { replace: true });
  }, [canonicalSearch, location.search, setSearchParams]);

  const agenda = useAgenda(scope);
  const listRef = useRef<HTMLUListElement>(null);
  // Índice do 1º cartão da página pedida em "Mostrar mais" (alvo do foco se o botão sumir na última página)
  const firstNewRowRef = useRef<number | null>(null);

  const rowCount = agenda.items.length;
  const { hasMore } = agenda;
  useEffect(() => {
    const firstNew = firstNewRowRef.current;
    if (firstNew === null || rowCount <= firstNew) return;
    firstNewRowRef.current = null;
    if (hasMore || !isFocusLost()) return;
    listRef.current?.children[firstNew]?.querySelector('a')?.focus();
  }, [rowCount, hasMore]);

  const loadMore = (): void => {
    firstNewRowRef.current = rowCount;
    if (agenda.isLoadMoreError) agenda.retryLoadMore();
    else agenda.loadMore();
  };

  let content;
  if (agenda.isError) {
    content = <ErrorState message={agenda.errorMessage} onRetry={agenda.retry} />;
  } else if (agenda.isLoading) {
    // A região sempre montada abaixo anuncia o carregamento; este é só o visual
    content = (
      <div aria-hidden="true">
        <Loading label={LOADING_APPOINTMENTS_LABEL} />
      </div>
    );
  } else if (agenda.isEmpty) {
    content = (
      <EmptyState
        icon={<CalendarIcon />}
        title={agenda.emptyTitle}
        description={agenda.emptyDescription}
        action={<ButtonLink to={paths.explore} label={EXPLORE_STORES_LABEL} variant="secondary" />}
      />
    );
  } else {
    content = (
      <>
        <ul ref={listRef} className={styles.list}>
          {agenda.items.map((appointment) => (
            <li key={appointment.id} className={styles.item}>
              <AppointmentCard appointment={appointment} to={appointmentDetailPath(appointment.id)} />
            </li>
          ))}
        </ul>
        {agenda.isLoadMoreError ? (
          <p role="alert" className={styles.loadMoreError}>
            {agenda.errorMessage}
          </p>
        ) : null}
        {/* Um botão só (mesmo nó) para "Mostrar mais" e "Tentar novamente": o foco fica nele quando a página falha.
            Ocupado sem desabilitar (aria-disabled), para o foco não sair dele enquanto a página chega */}
        {agenda.hasMore ? (
          <div className={styles.loadMore}>
            <Button
              label={agenda.isLoadMoreError ? RETRY_LABEL : LOAD_MORE_APPOINTMENTS_LABEL}
              variant="secondary"
              aria-busy={agenda.isLoadingMore || undefined}
              aria-disabled={agenda.isLoadingMore || undefined}
              onClick={loadMore}
            />
          </div>
        ) : null}
      </>
    );
  }

  return (
    <Page
      title={AGENDA_TITLE}
      actions={<ButtonLink to={paths.explore} label={NEW_APPOINTMENT_LABEL} icon={<PlusIcon />} />}
    >
      <div className={styles.column}>
        <SegmentedNav
          label={AGENDA_TABS_LABEL}
          items={[
            { label: UPCOMING_TAB_LABEL, to: agendaPath('upcoming'), isCurrent: scope === 'upcoming' },
            { label: PAST_TAB_LABEL, to: agendaPath('past'), isCurrent: scope === 'past' },
          ]}
        />
        <p role="status" className="visually-hidden">
          {agenda.announcement}
        </p>
        {content}
      </div>
    </Page>
  );
}

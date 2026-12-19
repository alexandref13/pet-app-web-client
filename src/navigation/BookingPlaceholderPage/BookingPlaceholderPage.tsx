import { useRef } from 'react';
import { useSearchParams } from 'react-router';

import { EmptyState } from '@/shared/components/EmptyState/EmptyState';
import { ErrorState } from '@/shared/components/ErrorState/ErrorState';
import { Loading } from '@/shared/components/Loading/Loading';
import { Page } from '@/shared/components/Page/Page';

import { AccountRequirementsDialog } from '../AccountRequirementsDialog';
import { BOOKING_SERVICE_PARAM } from '../paths';
import { NAV_ICONS } from '../SiteLayout/nav-icons';
import { useAccountRequirementsChecklist } from '../use-account-requirements-checklist';

export const BOOKING_PLACEHOLDER_TITLE = 'Agendar';
export const BOOKING_CHECKING_LABEL = 'Conferindo sua conta';
export const BOOKING_BLOCKED_TITLE = 'Faltam alguns itens na sua conta';
export const BOOKING_BLOCKED_DESCRIPTION = 'Resolva as pendências para agendar.';
export const BOOKING_SHOW_REQUIREMENTS_LABEL = 'Ver pendências';

function noop(): void {}

// Provisório (WC-004/WC-006): o agendamento real chega na WC-005. Já confere as pendências da conta ao abrir, para o
// checklist "Antes de continuar" poder ser conferido no navegador. A seleção levada é só o serviço da busca.
export function BookingPlaceholderPage() {
  const [searchParams] = useSearchParams();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const checklist = useAccountRequirementsChecklist({
    action: 'booking',
    getSelection: () => ({ serviceId: searchParams.get(BOOKING_SERVICE_PARAM) }),
    onContinue: noop,
    focusAfterCloseRef: titleRef,
  });

  return (
    <Page title={BOOKING_PLACEHOLDER_TITLE} titleRef={titleRef}>
      {checklist.gate === 'checking' ? <Loading label={BOOKING_CHECKING_LABEL} /> : null}
      {checklist.gate === 'unavailable' ? <ErrorState onRetry={checklist.retry} /> : null}
      {checklist.gate === 'blocked' ? (
        <EmptyState
          icon={NAV_ICONS.calendar}
          title={BOOKING_BLOCKED_TITLE}
          description={BOOKING_BLOCKED_DESCRIPTION}
          actionLabel={BOOKING_SHOW_REQUIREMENTS_LABEL}
          onAction={checklist.open}
        />
      ) : null}
      {checklist.gate === 'ready' ? (
        <EmptyState
          icon={NAV_ICONS.calendar}
          title="Em breve"
          description="Esta parte do site ainda está sendo construída."
        />
      ) : null}
      <AccountRequirementsDialog {...checklist.dialogProps} />
    </Page>
  );
}

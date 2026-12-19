import { useEffect, useRef } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router';

import { AccountRequirementsDialog } from '@/navigation/AccountRequirementsDialog';
import {
  appointmentDetailPath,
  BOOKING_SERVICE_PARAM,
  BOOKING_STEP_PARAM,
  bookingConfirmedPath,
  bookingStepPath,
  paths,
  storeProfilePath,
  type BookingStep,
} from '@/navigation/paths';
import { toReturnOnlyLinkState } from '@/navigation/requirements-return';
import { toReturnPath } from '@/navigation/return-path';
import { useAccountRequirementsChecklist } from '@/navigation/use-account-requirements-checklist';
import { ActionBar } from '@/shared/components/ActionBar/ActionBar';
import { Button } from '@/shared/components/Button/Button';
import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { EmptyState } from '@/shared/components/EmptyState/EmptyState';
import { ErrorState } from '@/shared/components/ErrorState/ErrorState';
import { ArrowRightIcon, CalendarIcon, StoreIcon } from '@/shared/components/Icon/icons';
import { Loading } from '@/shared/components/Loading/Loading';
import { useDocumentTitle } from '@/shared/components/Page/use-document-title';
import { Stepper } from '@/shared/components/Stepper/Stepper';

import { useBookingConfirmStep } from '../../../controllers/use-booking-confirm-step';
import { useBookingDateStep } from '../../../controllers/use-booking-date-step';
import { readBookingSelection, useBookingFlow, type BookingNavigator } from '../../../controllers/use-booking-flow';
import { useBookingPetStep } from '../../../controllers/use-booking-pet-step';
import {
  BACK_LABEL,
  BACK_TO_STORE_LABEL,
  BOOKING_BLOCKED_DESCRIPTION,
  BOOKING_BLOCKED_TITLE,
  BOOKING_CHECKING_LABEL,
  BOOKING_PAGE_TITLE,
  BOOKING_SERVICE_LOADING_LABEL,
  BOOKING_SERVICE_UNAVAILABLE_TITLE,
  BOOKING_SHOW_REQUIREMENTS_LABEL,
  CONTINUE_LABEL,
  DATE_TO_CHOOSE_LABEL,
  STEP_DONE_SUFFIX,
  STEPPER_LABEL,
  SUMMARY_DATE_LABEL,
  SUMMARY_PET_LABEL,
  SUMMARY_PROFESSIONAL_LABEL,
  SUMMARY_SERVICE_LABEL,
  SUMMARY_STORE_LABEL,
  SUMMARY_TITLE,
  TOP_BAR_BACK_LABEL,
  TOP_BAR_CLOSE_LABEL,
  TOTAL_LABEL,
} from '../../../service/booking-copy';
import { CONFIRM_BOOKING_LABEL, CONFIRM_LABEL, CONFIRM_LABEL_SUFFIX } from '../../../service/booking-confirm-copy';
import {
  BOOKING_STEP_COUNT,
  BOOKING_STEP_LABELS,
  parseBookingStep,
  readBookingFrom,
  toBookingFromState,
} from '../../../service/booking-steps';
import { BookingSummary, type BookingSummaryRow } from '../../components/BookingSummary/BookingSummary';
import { BookingTopBar } from '../../components/BookingTopBar/BookingTopBar';
import { ConfirmStep } from '../../components/ConfirmStep/ConfirmStep';
import { DateStep } from '../../components/DateStep/DateStep';
import { PetStep } from '../../components/PetStep/PetStep';

import styles from './BookingPage.module.css';

const TITLE_ID = 'booking-title';
const CONFIRM_FORM_ID = 'booking-confirm-form';

function noop(): void {}

// /lojas/:storeId/agendar?servico=&passo= (WC-005): a mesma rota e os mesmos 3 passos em qualquer largura. Outro
// serviço (ou loja) remonta o fluxo do zero.
export function BookingPage() {
  const { storeId = '' } = useParams();
  const [searchParams] = useSearchParams();
  const serviceId = searchParams.get(BOOKING_SERVICE_PARAM);
  return <BookingScreen key={`${storeId}|${serviceId ?? ''}`} storeId={storeId} serviceId={serviceId} />;
}

type BookingScreenProps = { storeId: string; serviceId: string | null };

function BookingScreen({ storeId, serviceId }: BookingScreenProps) {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const step = parseBookingStep(searchParams.get(BOOKING_STEP_PARAM));
  const titleRef = useRef<HTMLHeadingElement>(null);
  // "Confirmar" usado no envio (barra ou coluna): o checklist aberto pelo 403 devolve o foco a ele, sem reenviar
  const confirmFocusRef = useRef<HTMLElement | null>(null);
  useDocumentTitle(BOOKING_PAGE_TITLE);

  // Pendências da conta antes dos passos (WC-006): a seleção atual viaja com as linhas e volta em resumedSelection
  const checklist = useAccountRequirementsChecklist({
    action: 'booking',
    getSelection: readBookingSelection,
    onContinue: noop,
    focusAfterCloseRef: step === 3 ? confirmFocusRef : titleRef,
  });

  const serviceParam = serviceId ?? '';
  const navigator: BookingNavigator = {
    pushStep: (target: BookingStep) =>
      void navigate(bookingStepPath(storeId, serviceParam, target), { state: toBookingFromState(step) }),
    replaceStep: (target: BookingStep) => void navigate(bookingStepPath(storeId, serviceParam, target), { replace: true }),
    historyBack: () => void navigate(-1),
    toStore: () => void navigate(storeProfilePath(storeId)),
  };
  const flow = useBookingFlow({
    storeId,
    serviceId,
    step,
    cameFrom: readBookingFrom(location.state),
    gate: checklist.gate,
    resumedSelection: checklist.resumedSelection,
    navigator,
  });
  const petStep = useBookingPetStep(flow);
  const dateStep = useBookingDateStep(flow);
  const confirmStep = useBookingConfirmStep({
    flow,
    openRequirements: checklist.openFromApiError,
    confirmFocusRef,
    // O passo 3 sai do histórico (A3): o Voltar da página de confirmado cai no passo 2, já sem rascunho
    onBooked: (appointmentId) => void navigate(bookingConfirmedPath(appointmentId), { replace: true }),
  });

  // Foco no h1 a cada troca de passo (não na abertura)
  const shownStepRef = useRef(step);
  useEffect(() => {
    if (shownStepRef.current === step) return;
    shownStepRef.current = step;
    titleRef.current?.focus();
  }, [step]);

  const isReady = flow.status === 'ready';
  const { summary } = flow;
  const summaryRows: BookingSummaryRow[] = [
    { label: SUMMARY_STORE_LABEL, value: summary.storeName },
    { label: SUMMARY_SERVICE_LABEL, value: summary.serviceName },
    { label: SUMMARY_PET_LABEL, value: summary.petName ?? DATE_TO_CHOOSE_LABEL, isPending: summary.petName === null },
    ...(summary.professionalValue ? [{ label: SUMMARY_PROFESSIONAL_LABEL, value: summary.professionalValue }] : []),
    { label: SUMMARY_DATE_LABEL, value: summary.dateValue ?? DATE_TO_CHOOSE_LABEL, isPending: summary.dateValue === null },
  ];

  let statusContent = null;
  if (flow.status === 'checking') statusContent = <Loading label={BOOKING_CHECKING_LABEL} />;
  else if (flow.status === 'gateUnavailable') statusContent = <ErrorState onRetry={checklist.retry} />;
  else if (flow.status === 'blocked') {
    statusContent = (
      <EmptyState
        icon={<CalendarIcon />}
        title={BOOKING_BLOCKED_TITLE}
        description={BOOKING_BLOCKED_DESCRIPTION}
        actionLabel={BOOKING_SHOW_REQUIREMENTS_LABEL}
        onAction={checklist.open}
      />
    );
  } else if (flow.status === 'loading') statusContent = <Loading label={BOOKING_SERVICE_LOADING_LABEL} />;
  else if (flow.status === 'unavailable') {
    statusContent = (
      <EmptyState
        icon={<StoreIcon />}
        title={BOOKING_SERVICE_UNAVAILABLE_TITLE}
        action={<ButtonLink to={storeProfilePath(storeId)} label={BACK_TO_STORE_LABEL} />}
      />
    );
  } else if (flow.status === 'error') {
    statusContent = <ErrorState message={flow.serviceErrorMessage} onRetry={flow.retryService} />;
  }

  const continueButton = (
    <Button label={CONTINUE_LABEL} trailingIcon={<ArrowRightIcon />} onClick={flow.continueFlow} />
  );
  // Envio ocupado mas focável (aria-busy + aria-disabled): o foco fica no Confirmar durante e depois do erro
  const confirmBusyProps = {
    type: 'submit' as const,
    form: CONFIRM_FORM_ID,
    'aria-busy': confirmStep.isSubmitting || undefined,
    'aria-disabled': confirmStep.isSubmitting || undefined,
  };
  const addPetState = toReturnOnlyLinkState(toReturnPath(location));

  let stepContent;
  if (step === 1) {
    stepContent = (
      <PetStep
        isLoading={petStep.isLoading}
        isError={petStep.isError}
        errorMessage={petStep.errorMessage}
        onRetry={petStep.retry}
        petOptions={petStep.petOptions}
        hasCompatiblePet={petStep.hasCompatiblePet}
        sizesHint={petStep.sizesHint}
        selectedPetId={petStep.selectedPetId}
        petError={petStep.petError}
        onSelectPet={petStep.selectPet}
        professional={petStep.professional}
        professionalError={petStep.professionalError}
        onSelectProfessional={petStep.selectProfessional}
        addPetTo={paths.petNew}
        addPetState={addPetState}
        petGroupRef={flow.refs.petGroupRef}
        professionalGroupRef={flow.refs.professionalGroupRef}
      />
    );
  } else if (step === 2) {
    stepContent = (
      <DateStep
        isLoading={dateStep.isLoading}
        isError={dateStep.isError}
        errorMessage={dateStep.errorMessage}
        onRetry={dateStep.retry}
        isEmpty={dateStep.isEmpty}
        canChooseOtherProfessional={dateStep.canChooseOtherProfessional}
        onChooseOtherProfessional={dateStep.chooseOtherProfessional}
        days={dateStep.days}
        selectedDate={dateStep.selectedDate}
        onSelectDate={dateStep.selectDate}
        slotGroups={dateStep.slotGroups}
        selectedSlot={dateStep.selectedSlot}
        onSelectSlot={dateStep.selectSlot}
        slotError={dateStep.slotError}
        announcement={dateStep.announcement}
        canLoadMore={dateStep.canLoadMore}
        isLoadingMore={dateStep.isLoadingMore}
        loadMoreErrorMessage={dateStep.loadMoreErrorMessage}
        onLoadMore={() => void dateStep.loadMore()}
        dayGroupRef={dateStep.dayGroupRef}
        slotGroupRef={flow.refs.slotGroupRef}
      />
    );
  } else {
    const conflictId = confirmStep.error?.conflictAppointmentId ?? null;
    stepContent = (
      <ConfirmStep
        formId={CONFIRM_FORM_ID}
        view={confirmStep.view}
        changeTo={bookingStepPath(storeId, serviceParam, 1)}
        note={confirmStep.note}
        onSubmit={confirmStep.submit}
        limitAnnouncement={confirmStep.limitAnnouncement}
        statusMessage={confirmStep.statusMessage}
        error={confirmStep.error}
        conflictTo={conflictId ? appointmentDetailPath(conflictId) : null}
        storeTo={storeProfilePath(storeId)}
        agendaTo={paths.agenda}
        onChooseTime={confirmStep.chooseOtherTime}
        onChoosePet={confirmStep.choosePet}
        onBackToStore={confirmStep.backToStore}
      />
    );
  }

  return (
    <div className={styles.screen}>
      <BookingTopBar
        title={BOOKING_PAGE_TITLE}
        stepLabel={`Passo ${step} de ${BOOKING_STEP_COUNT}`}
        backLabel={TOP_BAR_BACK_LABEL}
        closeLabel={TOP_BAR_CLOSE_LABEL}
        onBack={flow.goBack}
        onClose={flow.close}
      />
      <section className={styles.page} aria-labelledby={TITLE_ID}>
        <div className={styles.container}>
          <div className={styles.head}>
            {isReady ? (
              <Stepper label={STEPPER_LABEL} steps={BOOKING_STEP_LABELS} current={step} doneSuffix={STEP_DONE_SUFFIX} />
            ) : null}
            <h1 id={TITLE_ID} ref={titleRef} tabIndex={-1} className={styles.title}>
              {isReady ? flow.title : BOOKING_PAGE_TITLE}
            </h1>
            {isReady && flow.subtitle ? <p className={styles.subtitle}>{flow.subtitle}</p> : null}
          </div>
          {isReady ? (
            <div className={styles.layout}>
              <div className={styles.content}>
                {/* Avisos do passo: região sempre montada, o texto entra depois */}
                <p role="status" className={flow.notice ? styles.notice : 'visually-hidden'}>
                  {flow.notice}
                </p>
                {stepContent}
              </div>
              <BookingSummary
                title={SUMMARY_TITLE}
                rows={summaryRows}
                totalLabel={TOTAL_LABEL}
                priceLabel={summary.priceLabel}
                actions={
                  <>
                    {step === 3 ? <Button {...confirmBusyProps} label={CONFIRM_BOOKING_LABEL} /> : continueButton}
                    {step !== 1 ? <Button variant="quiet" label={BACK_LABEL} onClick={flow.goBack} /> : null}
                  </>
                }
              />
            </div>
          ) : (
            statusContent
          )}
        </div>
        {isReady ? (
          <ActionBar
            hideFromDesktop
            summary={
              <>
                <span className={styles.barLabel}>{step === 2 && summary.dateValue ? summary.dateValue : TOTAL_LABEL}</span>
                <span className={styles.barPrice}>{summary.priceLabel}</span>
              </>
            }
            action={
              step === 3 ? (
                <Button {...confirmBusyProps} label={CONFIRM_LABEL} labelSuffix={CONFIRM_LABEL_SUFFIX} />
              ) : (
                continueButton
              )
            }
          />
        ) : null}
      </section>
      <AccountRequirementsDialog {...checklist.dialogProps} />
    </div>
  );
}

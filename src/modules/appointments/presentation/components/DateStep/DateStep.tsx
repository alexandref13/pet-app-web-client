import { useId, type Ref } from 'react';

import { Button } from '@/shared/components/Button/Button';
import type { ChoiceGroupHandle } from '@/shared/components/ChoiceChip/ChoiceChip';
import { DayPicker, type DayChoice } from '@/shared/components/DayPicker/DayPicker';
import { EmptyState } from '@/shared/components/EmptyState/EmptyState';
import { ErrorState } from '@/shared/components/ErrorState/ErrorState';
import { CalendarIcon, ClockIcon, InfoIcon } from '@/shared/components/Icon/icons';
import { SlotGrid, type SlotChoiceGroup } from '@/shared/components/SlotGrid/SlotGrid';

import {
  CHOOSE_OTHER_PROFESSIONAL_LABEL,
  DAY_GROUP_LABEL,
  MORE_DAYS_LABEL,
  NO_SLOTS_IN_WINDOW_DESCRIPTION,
  NO_SLOTS_IN_WINDOW_TITLE,
  SLOT_GROUP_LABEL,
  SLOTS_LOADING_LABEL,
  TIME_ZONE_NOTE,
} from '../../../service/booking-copy';

import styles from './DateStep.module.css';

const RETRY_LABEL = 'Tentar novamente';

type DateStepProps = {
  isLoading: boolean;
  isError: boolean;
  errorMessage: string;
  onRetry: () => void;
  isEmpty: boolean;
  canChooseOtherProfessional: boolean;
  onChooseOtherProfessional: () => void;
  days: readonly DayChoice[];
  selectedDate: string | null;
  onSelectDate: (date: string) => void;
  slotGroups: readonly SlotChoiceGroup[];
  selectedSlot: string | null;
  onSelectSlot: (startsAt: string) => void;
  slotError?: string;
  announcement: string;
  canLoadMore: boolean;
  isLoadingMore: boolean;
  loadMoreErrorMessage: string | null;
  onLoadMore: () => void;
  dayGroupRef: Ref<ChoiceGroupHandle>;
  slotGroupRef: Ref<ChoiceGroupHandle>;
};

// Passo 2 (design v1 frame 06): dias, "Mostrar mais dias" e os horários do dia por período. A região de anúncios
// fica sempre montada (carregando, "N horários em 5 de dezembro", "Mais dias carregados")
export function DateStep({
  isLoading,
  isError,
  errorMessage,
  onRetry,
  isEmpty,
  canChooseOtherProfessional,
  onChooseOtherProfessional,
  days,
  selectedDate,
  onSelectDate,
  slotGroups,
  selectedSlot,
  onSelectSlot,
  slotError,
  announcement,
  canLoadMore,
  isLoadingMore,
  loadMoreErrorMessage,
  onLoadMore,
  dayGroupRef,
  slotGroupRef,
}: DateStepProps) {
  const id = useId();
  const loadMoreErrorId = `${id}-more-error`;

  let content;
  if (isLoading) {
    // Só visual: quem anuncia é a região sempre montada
    content = (
      <div className={styles.loading} aria-hidden="true">
        <span className={styles.spinner} />
        {SLOTS_LOADING_LABEL}
      </div>
    );
  } else if (isError) {
    content = <ErrorState message={errorMessage} onRetry={onRetry} />;
  } else if (isEmpty) {
    content = (
      <EmptyState
        icon={<CalendarIcon />}
        title={NO_SLOTS_IN_WINDOW_TITLE}
        description={NO_SLOTS_IN_WINDOW_DESCRIPTION}
        actionLabel={canChooseOtherProfessional ? CHOOSE_OTHER_PROFESSIONAL_LABEL : undefined}
        onAction={canChooseOtherProfessional ? onChooseOtherProfessional : undefined}
      />
    );
  } else {
    content = (
      <>
        <div className={styles.days}>
          <DayPicker
            ref={dayGroupRef}
            legend={DAY_GROUP_LABEL}
            name={`${id}-day`}
            days={days}
            value={selectedDate}
            onChange={onSelectDate}
          />
          {canLoadMore || loadMoreErrorMessage ? (
            <div className={styles.more}>
              {loadMoreErrorMessage ? (
                <p id={loadMoreErrorId} role="alert" className={styles.moreError}>
                  {loadMoreErrorMessage}
                </p>
              ) : null}
              <Button
                variant="secondary"
                label={loadMoreErrorMessage ? RETRY_LABEL : MORE_DAYS_LABEL}
                aria-busy={isLoadingMore || undefined}
                aria-disabled={isLoadingMore || undefined}
                aria-describedby={loadMoreErrorMessage ? loadMoreErrorId : undefined}
                onClick={() => {
                  if (!isLoadingMore) onLoadMore();
                }}
              />
            </div>
          ) : null}
        </div>
        {slotGroups.length > 0 ? (
          <SlotGrid
            ref={slotGroupRef}
            legend={SLOT_GROUP_LABEL}
            name={`${id}-slot`}
            groups={slotGroups}
            value={selectedSlot}
            onChange={onSelectSlot}
            error={slotError}
            periodIcon={<ClockIcon />}
          />
        ) : null}
        <p className={styles.note}>
          <InfoIcon />
          {TIME_ZONE_NOTE}
        </p>
      </>
    );
  }

  return (
    <div className={styles.step}>
      <p role="status" className="visually-hidden">
        {announcement}
      </p>
      {content}
    </div>
  );
}

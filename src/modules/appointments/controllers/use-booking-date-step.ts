import { useMemo, useRef, useState } from 'react';

import type { ChoiceGroupHandle } from '@/shared/components/ChoiceChip/ChoiceChip';
import { getErrorMessage } from '@/shared/helpers/get-error-message';
import { hasApiErrorCode, PROFESSIONAL_NOT_FOUND } from '@/shared/helpers/has-api-error-code';

import { MORE_DAYS_LOADED_LABEL, SLOTS_LOADING_LABEL } from '../service/booking-copy';
import { slotsAnnouncement, toDayChipView, toSlotGroups } from '../service/booking-formatters';

import type { BookingFlow } from './use-booking-flow';

// Passo 2 (MOB-018): dias (chips) e horários do dia escolhido, já sem os conflitos do pet; "Mostrar mais dias" depois
// da busca automática; anúncios numa região sempre montada
export function useBookingDateStep(flow: BookingFlow) {
  const { availability, draft, professionalStep } = flow;
  const { query, days, hasFreeDay, isAgendaPending, isAutoPaging } = availability;
  const [hasLoadedMore, setHasLoadedMore] = useState(false);
  const dayGroupRef = useRef<ChoiceGroupHandle>(null);

  const dayViews = useMemo(() => days.map(toDayChipView), [days]);
  const selectedDate = draft?.date ?? null;
  const selectedDay = useMemo(() => days.find((day) => day.date === selectedDate), [days, selectedDate]);
  const slotGroups = useMemo(
    () => (selectedDay ? toSlotGroups(selectedDay.slots, selectedDay.date) : []),
    [selectedDay],
  );

  const hasData = query.data !== undefined;
  // Carregando = disponibilidade ou agenda pendente, ou a busca automática ainda procurando um dia livre
  const isLoading = (!hasData && query.isPending) || isAgendaPending || isAutoPaging;
  // O 404 do profissional é tratado pelo fluxo (volta ao passo 1); o da loja/serviço vira "indisponível"
  const isError = !hasData && query.isError && !hasApiErrorCode(query.error, PROFESSIONAL_NOT_FOUND);
  const isEmpty = hasData && !isLoading && !query.hasNextPage && !hasFreeDay;

  let announcement = '';
  if (isLoading) announcement = SLOTS_LOADING_LABEL;
  else if (hasLoadedMore) announcement = MORE_DAYS_LOADED_LABEL;
  else if (selectedDay) announcement = slotsAnnouncement(selectedDay.slots.length, selectedDay.date);

  return {
    isLoading,
    isError,
    errorMessage: getErrorMessage(query.error),
    retry: availability.retry,
    isEmpty,
    // "Escolher outro profissional" no vazio só quando o tutor escolheu (passo não pulado)
    canChooseOtherProfessional: professionalStep.kind === 'choose',
    chooseOtherProfessional: () => flow.goToStep(1),
    days: dayViews,
    selectedDate,
    slotGroups,
    selectedSlot: draft?.slot?.startsAt ?? null,
    slotError: flow.errors.slot,
    announcement,
    dayGroupRef,
    canLoadMore: hasData && !isLoading && query.hasNextPage,
    isLoadingMore: query.isFetchingNextPage && !isAutoPaging,
    loadMoreErrorMessage: query.isFetchNextPageError ? getErrorMessage(query.error) : null,
    loadMore: async () => {
      setHasLoadedMore(false);
      const result = await query.fetchNextPage({ cancelRefetch: false });
      if (result.isError) return;
      setHasLoadedMore(true);
      // O botão some na última página: o foco vai para o dia marcado em vez de cair no <body>
      if (!result.hasNextPage) dayGroupRef.current?.focus();
    },
    selectDate: (date: string) => {
      setHasLoadedMore(false);
      flow.selectDate(date);
    },
    selectSlot: (startsAt: string) => {
      const slot = selectedDay?.slots.find((item) => item.startsAt === startsAt);
      if (slot) flow.selectSlot(slot);
    },
  };
}

export type BookingDateStep = ReturnType<typeof useBookingDateStep>;

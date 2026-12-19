import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import { usePetUpcomingAppointmentsQuery } from '@/data/queries/use-pet-upcoming-appointments-query';
import { usePetsQuery } from '@/data/queries/use-pets-query';
import type { BookingStep } from '@/navigation/paths';
import type { RequirementsSelection } from '@/navigation/requirements-return';
import type { RequirementsGate } from '@/navigation/use-account-requirements-checklist';
import type { ChoiceGroupHandle } from '@/shared/components/ChoiceChip/ChoiceChip';
import { getErrorMessage } from '@/shared/helpers/get-error-message';
import {
  hasApiErrorCode,
  hasApiErrorStatus,
  PROFESSIONAL_NOT_FOUND,
  SERVICE_NOT_FOUND,
  STORE_NOT_FOUND,
} from '@/shared/helpers/has-api-error-code';
import { formatCents } from '@/shared/utils/money';
import { saoPauloToday } from '@/shared/utils/sao-paulo-time';
import { isUuid } from '@/shared/utils/uuid';
import {
  useBookingDraftStore,
  type BookingDraft,
  type BookingSlot,
  type ProfessionalChoice,
} from '@/store/use-booking-draft-store';

import type { AvailabilityDay } from '../data/models/availability';
import type { Professional } from '../data/models/professional';
import { useAvailabilityInfiniteQuery } from '../data/queries/use-availability-infinite-query';
import { useBookingServiceQuery } from '../data/queries/use-booking-service-query';
import { useServiceProfessionalsQuery } from '../data/queries/use-service-professionals-query';
import {
  DRAFT_CHANGED_NOTICE,
  PET_REQUIRED_MESSAGE,
  PROFESSIONAL_GONE_NOTICE,
  PROFESSIONAL_REQUIRED_MESSAGE,
  SLOT_REQUIRED_MESSAGE,
} from '../service/booking-copy';
import { PET_GONE_NOTICE } from '../service/booking-confirm-copy';
import {
  firstIncompleteStep,
  fromSelectionRecord,
  isSameDraft,
  reconcileDraft,
  toSelectionRecord,
} from '../service/booking-draft';
import { dateStepSubtitle, formatSlotSummary, petStepSubtitle } from '../service/booking-formatters';
import { professionalIdOf, professionalSummaryValue } from '../service/booking-professional';
import { BOOKING_STEP_TITLES, nextStep, previousStep } from '../service/booking-steps';
import { mergeDays } from '../service/booking-window';
import { hidePetConflictsInDays, petBusyIntervals } from '../service/pet-schedule';
import { resolveProfessionalStep } from '../service/professional-step';

// O que o fluxo pede à página (o controller não importa React Router)
export type BookingNavigator = {
  // Continuar: push do passo seguinte (com bookingFrom = passo atual)
  pushStep: (step: BookingStep) => void;
  // Correções do guarda e "Voltar" sem a entrada anterior no histórico
  replaceStep: (step: BookingStep) => void;
  historyBack: () => void;
  // Página da loja (Voltar no passo 1 e Sair)
  toStore: () => void;
};

// Estado da página antes dos passos
export type BookingFlowStatus = 'checking' | 'blocked' | 'gateUnavailable' | 'loading' | 'unavailable' | 'error' | 'ready';

export type BookingStepErrors = { pet?: string; professional?: string; slot?: string };

// Aviso do topo do passo. changed/professional: WC-005. slot/size/pet: erros do confirmar (WC-017) que voltam a um
// passo; esses o guarda não troca por "Algumas escolhas mudaram" (a escolha velha já foi apagada)
export type BookingNoticeKind = 'changed' | 'professional' | 'slot' | 'size' | 'pet';
type BookingNotice = { kind: BookingNoticeKind; text: string; rejectedPetId?: string };

const CONFIRM_NOTICE_KINDS: ReadonlySet<BookingNoticeKind> = new Set(['slot', 'size', 'pet']);

type UseBookingFlowParams = {
  storeId: string;
  serviceId: string | null;
  step: BookingStep;
  // Passo de onde o Continuar veio (estado do histórico), para o Voltar virar history back
  cameFrom: BookingStep | null;
  gate: RequirementsGate;
  // Seleção devolvida pelo checklist (WC-006), com precedência sobre o rascunho guardado
  resumedSelection: RequirementsSelection | null;
  navigator: BookingNavigator;
  // Injetável para teste; o padrão é o relógio do aparelho
  now?: () => Date;
};

const NO_DAYS: AvailabilityDay[] = [];
const NO_PROFESSIONALS: Professional[] = [];

// Seleção atual para o checklist de pendências (lida no clique de uma linha)
export function readBookingSelection(): RequirementsSelection {
  return toSelectionRecord(useBookingDraftStore.getState().draft);
}

// Abre o rascunho do serviço: seleção devolvida (mesmo serviço) > rascunho guardado (mesmo serviço) > vazio
function openDraft(storeId: string, serviceId: string | null, resumed: RequirementsSelection | null): void {
  if (serviceId === null) return;
  const store = useBookingDraftStore.getState();
  store.start(storeId, serviceId);
  const fromResume = resumed ? fromSelectionRecord(resumed) : null;
  if (fromResume && fromResume.storeId === storeId && fromResume.serviceId === serviceId) store.hydrate(fromResume);
}

function isNotFoundError(error: unknown): boolean {
  return (
    hasApiErrorCode(error, STORE_NOT_FOUND) ||
    hasApiErrorCode(error, SERVICE_NOT_FOUND) ||
    hasApiErrorStatus(error, 400)
  );
}

// Fluxo do agendamento (WC-005; MOB-012/018/021/030): portão da conta (travado depois de pronto), serviço, rascunho
// remontado e conferido (guarda só com dados assentados), disponibilidade paginada com a agenda do pet, navegação
// entre passos e o foco nos grupos que faltam. Os passos montados guardam o rascunho; perder um requisito no meio
// aparece no 403 do confirmar (WC-017), nunca desmontando os passos.
export function useBookingFlow({
  storeId,
  serviceId,
  step,
  cameFrom,
  gate,
  resumedSelection,
  navigator,
  now = () => new Date(),
}: UseBookingFlowParams) {
  useState(() => openDraft(storeId, serviceId, resumedSelection));
  const draft = useBookingDraftStore((state) => state.draft);
  const actions = useBookingDraftStore.getState();
  // Hoje em São Paulo, fixo durante a vida do fluxo (a janela de 60 dias parte daqui)
  const [from] = useState(() => saoPauloToday(now()));

  // Portão travado: depois de pronto, um /me novo sem um requisito não desmonta os passos
  const [hasBeenReady, setHasBeenReady] = useState(gate === 'ready');
  if (gate === 'ready' && !hasBeenReady) setHasBeenReady(true);
  const isGateReady = hasBeenReady || gate === 'ready';

  const hasValidIds = isUuid(storeId) && isUuid(serviceId);
  const safeServiceId = serviceId ?? '';
  const serviceQuery = useBookingServiceQuery(storeId, safeServiceId, hasValidIds);
  const service = serviceQuery.data;
  const canRun = isGateReady && service !== undefined && draft !== null;

  const petsQuery = usePetsQuery();
  const professionalsQuery = useServiceProfessionalsQuery(storeId, safeServiceId, hasValidIds && isGateReady);
  const professionalsData = professionalsQuery.data;
  const professionalStep = useMemo(() => resolveProfessionalStep(professionalsData ?? null), [professionalsData]);
  const professionals = professionalsData?.mode === 'ON' ? professionalsData.items : NO_PROFESSIONALS;
  const isProfessionalsSettled = !professionalsQuery.isFetching && (professionalsQuery.isSuccess || professionalsQuery.isError);

  // Disponibilidade e agenda do pet: só do passo 2 em diante, com pet e profissional escolhidos
  const petId = draft?.petId ?? null;
  const professional = draft?.professional ?? null;
  // Saindo do fluxo (agendado, serviço que sumiu): nada mais é buscado nem conferido; a navegação de saída vence
  const [isLeaving, setIsLeaving] = useState(false);
  const wantsAvailability = canRun && !isLeaving && step >= 2 && petId !== null && professional !== null;
  const availabilityQuery = useAvailabilityInfiniteQuery({
    storeId,
    serviceId: safeServiceId,
    professionalId: professionalIdOf(professional),
    from,
    enabled: wantsAvailability,
  });
  const agendaQuery = usePetUpcomingAppointmentsQuery(petId, wantsAvailability);
  const isAgendaSettled = !agendaQuery.isFetching && (agendaQuery.isSuccess || agendaQuery.isError);

  // Falha da agenda = sem filtro (nenhum erro na tela)
  const busy = useMemo(() => petBusyIntervals(agendaQuery.data ?? [], petId ?? ''), [agendaQuery.data, petId]);
  const pages = availabilityQuery.data?.pages;
  const days = useMemo(() => (pages ? hidePetConflictsInDays(mergeDays(pages), busy) : NO_DAYS), [pages, busy]);
  const hasFreeDay = days.some((day) => day.slots.length > 0);
  const lastLoadedDate = days.at(-1)?.date ?? null;
  const { hasNextPage, isFetching, isFetchNextPageError, isFetchingNextPage, fetchNextPage } = availabilityQuery;
  const hasAvailabilityData = pages !== undefined;
  const selectedDate = draft?.date ?? null;
  const needsCover = selectedDate !== null && lastLoadedDate !== null && selectedDate > lastLoadedDate && hasNextPage;

  // Busca páginas sozinha enquanto nenhum dia carregado tem horário livre (ou a data escolhida está mais à frente)
  const shouldAutoFetch =
    wantsAvailability &&
    availabilityQuery.isSuccess &&
    isAgendaSettled &&
    hasNextPage &&
    !isFetching &&
    !isFetchNextPageError &&
    (!hasFreeDay || needsCover);
  // A contagem de páginas entra nas dependências: o estado "buscando" entre duas páginas pode nem chegar a renderizar
  const pageCount = pages?.length ?? 0;
  useEffect(() => {
    if (shouldAutoFetch) void fetchNextPage({ cancelRefetch: false });
  }, [shouldAutoFetch, pageCount, fetchNextPage]);

  const isAvailabilityReady = wantsAvailability && hasAvailabilityData && !isFetching && isAgendaSettled && !needsCover;

  // Avisos no topo do passo; a próxima escolha limpa
  const [notice, setNotice] = useState<BookingNotice | null>(null);
  const [errors, setErrors] = useState<BookingStepErrors>({});

  // Guarda: só com dados assentados remonta o rascunho (puro, no render) e o efeito grava e manda ao primeiro passo
  // que falta
  // Pets em erro (sem dados) também assentam: o fluxo volta ao passo 1, que mostra o erro e o "Tentar novamente".
  // O rascunho fica como está (o pet não sumiu, só não carregou)
  const hasPetsFailed = petsQuery.data === undefined && petsQuery.isError;
  const isSettled =
    canRun &&
    (petsQuery.data !== undefined || hasPetsFailed) &&
    !petsQuery.isFetching &&
    isProfessionalsSettled &&
    !professionalsQuery.isFetching;
  const petItems = petsQuery.data?.items;
  const guard = useMemo(() => {
    // Saindo: o guarda não remonta o rascunho nem troca a URL (o horário recém-agendado já conflita com a agenda do
    // pet buscada de novo, e o replace para o passo 2 venceria a navegação para o confirmado)
    if (isLeaving || !isSettled || !draft || !service) return null;
    if (!petItems) return { draft, dropped: false, target: 1 as const };
    const result = reconcileDraft({
      draft,
      service,
      pets: petItems,
      professionalStep,
      professionals,
      days: isAvailabilityReady ? days : null,
    });
    let next: BookingDraft = result.draft;
    // Primeiro dia com horário, quando o rascunho não tem dia (o horário nunca é escolhido sozinho)
    if (step === 2 && isAvailabilityReady && next.date === null && next.petId !== null && next.professional !== null) {
      const firstFree = days.find((day) => day.slots.length > 0);
      if (firstFree) next = { ...next, date: firstFree.date, slot: null };
    }
    return { draft: next, dropped: result.dropped, target: firstIncompleteStep(next) };
  }, [isLeaving, isSettled, draft, service, petItems, professionalStep, professionals, isAvailabilityReady, days, step]);

  // Escolha guardada que saiu: aviso uma vez por rascunho conferido
  const [droppedFor, setDroppedFor] = useState<BookingDraft | null>(null);
  if (guard?.dropped && droppedFor !== draft) {
    setDroppedFor(draft);
    if (!notice || !CONFIRM_NOTICE_KINDS.has(notice.kind)) setNotice({ kind: 'changed', text: DRAFT_CHANGED_NOTICE });
  }

  // Passo de onde uma troca pedida pelo fluxo saiu (Voltar, erro do confirmar). Até a URL mudar, o guarda não navega:
  // o history back é assíncrono e um replace no meio trocaria a entrada errada
  const [leavingFrom, setLeavingFrom] = useState<BookingStep | null>(null);
  if (leavingFrom !== null && leavingFrom !== step) setLeavingFrom(null);

  const applyGuard = useEffectEvent(() => {
    if (!guard) return;
    if (!isSameDraft(guard.draft, draft)) actions.hydrate(guard.draft);
    if (step > guard.target && leavingFrom === null) navigator.replaceStep(guard.target);
  });
  useEffect(() => {
    if (guard) applyGuard();
  }, [guard]);

  // Profissional que sumiu (404 na disponibilidade, sem dados): volta ao passo 1 para escolher de novo
  const isProfessionalGone =
    wantsAvailability && !hasAvailabilityData && hasApiErrorCode(availabilityQuery.error, PROFESSIONAL_NOT_FOUND);
  const goneError = isProfessionalGone ? availabilityQuery.error : null;
  const [handledGoneError, setHandledGoneError] = useState<unknown>(null);
  if (goneError !== null && handledGoneError !== goneError) {
    setHandledGoneError(goneError);
    setNotice({ kind: 'professional', text: PROFESSIONAL_GONE_NOTICE });
  }
  // Profissional que saiu (passo 2 ou 404 do confirmar): apaga a escolha, busca a lista de novo e volta ao passo 1
  const leaveForProfessionalGone = () => {
    actions.clearFrom('professional');
    void professionalsQuery.refetch();
    navigator.replaceStep(1);
  };
  const handleProfessionalGone = useEffectEvent(leaveForProfessionalGone);
  useEffect(() => {
    if (isProfessionalGone) handleProfessionalGone();
  }, [isProfessionalGone]);

  // Saída que apaga o rascunho (agendado, "Voltar para a loja" do serviço que sumiu): o reset roda só quando a página
  // desmonta, depois da navegação; antes disso o guarda veria um rascunho vazio e voltaria ao passo 1
  // Se a saída chega com a página já desmontada (201 depois de o usuário sair), o reset é na hora
  const discardOnLeaveRef = useRef(false);
  const isMountedRef = useRef(false);
  useEffect(() => {
    const discardOnLeave = discardOnLeaveRef;
    const isMounted = isMountedRef;
    isMounted.current = true;
    return () => {
      isMounted.current = false;
      if (discardOnLeave.current) useBookingDraftStore.getState().reset();
    };
  }, []);

  // Alvos de foco do Continuar
  const petGroupRef = useRef<ChoiceGroupHandle>(null);
  const professionalGroupRef = useRef<ChoiceGroupHandle>(null);
  const slotGroupRef = useRef<ChoiceGroupHandle>(null);

  const showErrors = (next: BookingStepErrors, target: ChoiceGroupHandle | null) => {
    flushSync(() => setErrors(next));
    target?.focus();
  };

  const continueFlow = () => {
    if (!draft || !service) return;
    if (step === 1) {
      const next: BookingStepErrors = {};
      if (!draft.petId) next.pet = PET_REQUIRED_MESSAGE;
      if (!draft.professional) next.professional = PROFESSIONAL_REQUIRED_MESSAGE;
      if (next.pet || next.professional) {
        showErrors(next, next.pet ? petGroupRef.current : professionalGroupRef.current);
        return;
      }
    } else if (step === 2) {
      if (!draft.slot) {
        showErrors({ slot: SLOT_REQUIRED_MESSAGE }, slotGroupRef.current);
        return;
      }
    }
    const target = nextStep(step);
    if (target !== null) {
      setErrors({});
      navigator.pushStep(target);
    }
  };

  const goToStep = (target: BookingStep) => {
    setLeavingFrom(step);
    if (cameFrom === target && target === previousStep(step)) navigator.historyBack();
    else navigator.replaceStep(target);
  };

  // Erro do confirmar que volta a um passo: o aviso entra antes da troca (o h1 do passo recebe o foco)
  const returnWithNotice = (target: BookingStep, next: BookingNotice) => {
    setErrors({});
    setNotice(next);
    goToStep(target);
  };

  const goBack = () => {
    const target = previousStep(step);
    if (target === null) navigator.toStore();
    else goToStep(target);
  };

  // Uma escolha nova limpa o aviso do topo e o erro do grupo
  const choose = <T,>(apply: (value: T) => void, errorKey: keyof BookingStepErrors) => (value: T) => {
    setNotice(null);
    setErrors((current) => (current[errorKey] ? { ...current, [errorKey]: undefined } : current));
    apply(value);
  };

  let status: BookingFlowStatus = 'ready';
  if (!isGateReady) {
    if (gate === 'checking') status = 'checking';
    else if (gate === 'blocked') status = 'blocked';
    else status = 'gateUnavailable';
  } else if (!hasValidIds) status = 'unavailable';
  else if (service === undefined) {
    if (serviceQuery.isError) status = isNotFoundError(serviceQuery.error) ? 'unavailable' : 'error';
    else status = 'loading';
  } else if (wantsAvailability && !hasAvailabilityData && availabilityQuery.isError && isNotFoundError(availabilityQuery.error)) {
    // O serviço (ou a loja) sumiu entre o passo 1 e o 2
    status = 'unavailable';
  } else if (draft === null) status = 'loading';

  const petName = petsQuery.data?.items.find((pet) => pet.id === petId)?.name ?? null;
  const slot: BookingSlot | null = draft?.slot ?? null;
  const slotLabel = slot && draft?.date ? formatSlotSummary(draft.date, slot.localTime) : null;

  let subtitle = '';
  if (service) subtitle = step === 1 ? petStepSubtitle(service) : dateStepSubtitle(service, petName, professional);

  return {
    status,
    step,
    title: BOOKING_STEP_TITLES[step],
    subtitle,
    serviceErrorMessage: status === 'error' ? getErrorMessage(serviceQuery.error) : undefined,
    retryService: () => void serviceQuery.refetch(),
    service: service ?? null,
    draft,
    notice: notice?.text ?? null,
    // Pet recusado pelo porte (422 do confirmar): fica desabilitado enquanto o aviso aparece
    rejectedPetId: notice?.rejectedPetId ?? null,
    errors,
    from,
    // Resumo (coluna ≥ 1024 e barra de ação)
    summary: {
      storeName: service?.storeName ?? '',
      serviceName: service?.name ?? '',
      petName,
      professionalValue: professionalSummaryValue(professional),
      dateValue: slotLabel,
      priceLabel: service ? formatCents(service.priceCents) : '',
    },
    // Passo 1
    pets: petsQuery,
    professionalsQuery,
    professionalStep,
    // Passo 2
    availability: {
      query: availabilityQuery,
      days,
      hasFreeDay,
      isAgendaPending: wantsAvailability && agendaQuery.isPending,
      isAutoPaging: shouldAutoFetch || (isFetchingNextPage && !hasFreeDay),
      retry: () => {
        void availabilityQuery.refetch();
        void agendaQuery.refetch();
      },
    },
    refs: { petGroupRef, professionalGroupRef, slotGroupRef },
    selectPet: choose<string>((id) => actions.selectPet(id), 'pet'),
    selectProfessional: choose<ProfessionalChoice>((choice) => actions.selectProfessional(choice), 'professional'),
    selectDate: choose<string>((date) => actions.selectDate(date), 'slot'),
    selectSlot: choose<BookingSlot>((value) => actions.selectSlot(value), 'slot'),
    // Saída que apaga o rascunho: trava o guarda na hora (antes de qualquer refetch) e apaga ao desmontar
    leave: () => {
      if (!isMountedRef.current) {
        useBookingDraftStore.getState().reset();
        return;
      }
      discardOnLeaveRef.current = true;
      setIsLeaving(true);
    },
    // Passo 3: o texto digitado vai cru para o rascunho (Voltar/Avançar, recarga e a volta do checklist o mantêm)
    setNote: (note: string) => actions.setNote(note),
    // Erros do confirmar (WC-017)
    chooseOtherTime: () => {
      actions.clearFrom('slot');
      goToStep(2);
    },
    slotTaken: (message: string) => {
      actions.clearFrom('slot');
      returnWithNotice(2, { kind: 'slot', text: message });
    },
    petSizeRejected: (petId: string, message: string) => {
      actions.clearFrom('pet');
      returnWithNotice(1, { kind: 'size', text: message, rejectedPetId: petId });
    },
    petGone: () => {
      actions.clearFrom('pet');
      returnWithNotice(1, { kind: 'pet', text: PET_GONE_NOTICE });
    },
    professionalGone: () => {
      setLeavingFrom(step);
      setErrors({});
      setNotice({ kind: 'professional', text: PROFESSIONAL_GONE_NOTICE });
      leaveForProfessionalGone();
    },
    continueFlow,
    goBack,
    goToStep,
    // Sair: apaga o rascunho e volta à loja
    close: () => {
      actions.reset();
      navigator.toStore();
    },
  };
}

export type BookingFlow = ReturnType<typeof useBookingFlow>;

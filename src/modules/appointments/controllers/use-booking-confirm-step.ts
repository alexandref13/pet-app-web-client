import { useMemo, useRef, useState, type FormEvent, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { useForm, useWatch } from 'react-hook-form';

import type { CreateAppointmentInput } from '@/data/models/appointment';
import { getApiErrorDetails, getApiErrorRawDetails } from '@/shared/helpers/get-api-error-details';
import { getErrorMessage, getErrorMessageWithRetry } from '@/shared/helpers/get-error-message';
import {
  ACCOUNT_REQUIREMENTS_NOT_MET,
  hasApiErrorCode,
  NETWORK_ERROR,
  PET_NOT_FOUND,
  PET_SCHEDULE_CONFLICT,
  PET_SIZE_NOT_ACCEPTED,
  PROFESSIONAL_NOT_FOUND,
  SERVICE_NOT_FOUND,
  SLOT_UNAVAILABLE,
  STORE_NOT_FOUND,
  TIMEOUT,
  VALIDATION_ERROR,
} from '@/shared/helpers/has-api-error-code';
import { characterCountLabel, characterLimitLevel, characterLimitMessage } from '@/shared/utils/character-limit';

import { useBookingInvalidation } from '../data/queries/use-booking-invalidation';
import { useCreateAppointmentMutation } from '../data/queries/use-create-appointment-mutation';
import { petScheduleConflictMessage, toConfirmSummaryView } from '../service/appointment-formatters';
import {
  CONFIRMING_ANNOUNCEMENT,
  CUSTOMER_NOTE_MAX,
  CUSTOMER_NOTE_WIRE_FIELD,
  PET_NOT_FOUND_MESSAGE,
  PET_SIZE_NOT_ACCEPTED_FALLBACK_NOTICE,
  SERVICE_NOT_FOUND_MESSAGE,
  SLOT_TAKEN_FALLBACK_NOTICE,
  UNCERTAIN_RESULT_MESSAGE,
} from '../service/booking-confirm-copy';
import { professionalIdOf } from '../service/booking-professional';
import type { ConfirmError, ConfirmErrorAction } from '../service/confirm-error';
import { toPetScheduleConflict } from '../service/pet-schedule-conflict';

import type { BookingFlow } from './use-booking-flow';

type NoteFormValues = { customerNote: string };

type UseBookingConfirmStepParams = {
  flow: BookingFlow;
  // 403 ACCOUNT_REQUIREMENTS_NOT_MET → checklist (WC-006); false = nada para listar
  openRequirements: (error: unknown) => boolean;
  // Botão Confirmar usado no envio (barra ou coluna): o foco volta a ele depois do erro e ao fechar o checklist
  confirmFocusRef: RefObject<HTMLElement | null>;
  onBooked: (appointmentId: string) => void;
};

// Texto do servidor aparado; vazio → o texto padrão
function serverMessageOr(error: unknown, fallback: string): string {
  return getErrorMessage(error).trim() || fallback;
}

// O "Confirmar" visível (barra < 1024, coluna ≥ 1024); sem layout (jsdom), o primeiro do formulário
function visibleSubmitButton(form: HTMLFormElement | null): HTMLElement | null {
  if (!form) return null;
  const buttons = Array.from(document.querySelectorAll<HTMLElement>(`button[type="submit"][form="${form.id}"]`));
  return buttons.find((button) => button.getClientRects().length > 0) ?? buttons[0] ?? null;
}

// Passo 3 (WC-017; porta de mobile use-booking-confirm.ts): resumo do rascunho, observação para a loja e o POST,
// com os erros na ordem do mobile. Os que pedem outra escolha voltam ao passo 1 ou 2 com o aviso do fluxo.
export function useBookingConfirmStep({ flow, openRequirements, confirmFocusRef, onBooked }: UseBookingConfirmStepParams) {
  const { service, draft } = flow;
  const pet = flow.pets.data?.items.find((item) => item.id === draft?.petId) ?? null;
  // Agendou: o fluxo sai antes das invalidações do sucesso (o refetch da agenda do pet não pode reabrir o passo 2)
  const mutation = useCreateAppointmentMutation({ onCreated: flow.leave });
  const invalidate = useBookingInvalidation(service?.storeId ?? '', service?.id ?? '');
  const { register, control, getValues, getFieldState, setError, clearErrors, setFocus, formState } = useForm<NoteFormValues>({
    defaultValues: { customerNote: draft?.note ?? '' },
  });
  const [error, setConfirmError] = useState<ConfirmError | null>(null);
  // RHF isSubmitting não bloqueia dois envios no mesmo lote: o ref sim
  const isSubmittingRef = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const noteLength = useWatch({ control, name: 'customerNote' }).length;
  // Anúncio do limite só ao cruzar um limiar para cima; voltar abaixo limpa a região e rearma o aviso
  const level = characterLimitLevel(noteLength, CUSTOMER_NOTE_MAX);
  const [limit, setLimit] = useState({ level, message: '' });
  if (limit.level !== level) {
    setLimit({ level, message: level > limit.level ? characterLimitMessage(noteLength, CUSTOMER_NOTE_MAX) : '' });
  }

  const note = register('customerNote', {
    onChange: (event: { target: { value: string } }) => {
      // O erro do servidor (422) sai assim que o texto muda
      if (getFieldState('customerNote').error) clearErrors('customerNote');
      flow.setNote(event.target.value);
    },
  });

  const slot = draft?.slot ?? null;
  const date = draft?.date ?? null;
  const professional = draft?.professional ?? null;
  const view = useMemo(
    () => (service && pet && slot && date ? toConfirmSummaryView({ service, pet, date, slot, professional }) : null),
    [service, pet, slot, date, professional],
  );

  const fail = (message: string, action: ConfirmErrorAction | null, conflictAppointmentId: string | null = null) =>
    setConfirmError({ message, action, conflictAppointmentId });

  // isLeaving: o erro tira o usuário do passo 3 (o foco é do h1 do outro passo); a trava do envio solta mesmo assim
  const handleError = (failure: unknown): { isLeaving: boolean; focusNote: boolean } => {
    const stay = { isLeaving: false, focusNote: false };
    const leave = { isLeaving: true, focusNote: false };
    if (hasApiErrorCode(failure, ACCOUNT_REQUIREMENTS_NOT_MET)) {
      // details vazio: sem o que listar, a mensagem do servidor
      if (!openRequirements(failure)) fail(getErrorMessageWithRetry(failure), null);
      return stay;
    }
    if (hasApiErrorCode(failure, PET_SCHEDULE_CONFLICT)) {
      const conflict = toPetScheduleConflict(getApiErrorRawDetails(failure));
      invalidate.availability();
      // Inclui a agenda do pet: o horário em conflito some do passo 2
      invalidate.appointmentLists();
      fail(petScheduleConflictMessage(pet?.name ?? '', conflict, date ?? ''), 'chooseTime', conflict?.appointmentId ?? null);
      return stay;
    }
    if (hasApiErrorCode(failure, SLOT_UNAVAILABLE)) {
      invalidate.availability();
      flow.slotTaken(serverMessageOr(failure, SLOT_TAKEN_FALLBACK_NOTICE));
      return leave;
    }
    if (hasApiErrorCode(failure, PROFESSIONAL_NOT_FOUND)) {
      invalidate.availability();
      flow.professionalGone();
      return leave;
    }
    if (hasApiErrorCode(failure, PET_SIZE_NOT_ACCEPTED)) {
      // Porte não muda horários: a disponibilidade fica; o serviço (portes) e os pets são refeitos
      invalidate.service();
      invalidate.pets();
      flow.petSizeRejected(draft?.petId ?? '', serverMessageOr(failure, PET_SIZE_NOT_ACCEPTED_FALLBACK_NOTICE));
      return leave;
    }
    if (hasApiErrorCode(failure, VALIDATION_ERROR)) {
      const details = getApiErrorDetails(failure);
      const noteDetail = details.find((detail) => detail.field === CUSTOMER_NOTE_WIRE_FIELD);
      const other = details.find((detail) => detail.field !== CUSTOMER_NOTE_WIRE_FIELD);
      if (noteDetail) setError('customerNote', { type: 'server', message: noteDetail.message });
      // Só a observação: o horário segue válido, o erro fica no campo
      if (noteDetail && !other) return { isLeaving: false, focusNote: true };
      invalidate.availability();
      fail(other?.message ?? getErrorMessageWithRetry(failure), 'chooseTime');
      return stay;
    }
    if (hasApiErrorCode(failure, SERVICE_NOT_FOUND) || hasApiErrorCode(failure, STORE_NOT_FOUND)) {
      fail(SERVICE_NOT_FOUND_MESSAGE, 'backToStore');
      return stay;
    }
    if (hasApiErrorCode(failure, PET_NOT_FOUND)) {
      fail(PET_NOT_FOUND_MESSAGE, 'choosePet');
      return stay;
    }
    if (hasApiErrorCode(failure, NETWORK_ERROR) || hasApiErrorCode(failure, TIMEOUT)) {
      // O agendamento pode ter sido criado: a Agenda e os horários são refeitos
      invalidate.appointmentLists();
      invalidate.availability();
      fail(UNCERTAIN_RESULT_MESSAGE, 'viewAgenda');
      return stay;
    }
    // 429, 503, 5xx: a espera do Retry-After na mensagem; Confirmar de novo é o "tentar de novo"
    fail(getErrorMessageWithRetry(failure), null);
    return stay;
  };

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (isSubmittingRef.current || !service || !draft?.petId || !slot) return;
    const form = event.currentTarget;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    confirmFocusRef.current = submitter instanceof HTMLElement ? submitter : visibleSubmitButton(form);
    isSubmittingRef.current = true;
    setIsSubmitting(true);
    // Qualquer novo envio começa sem o erro anterior
    setConfirmError(null);
    clearErrors('customerNote');
    const input: CreateAppointmentInput = {
      serviceId: service.id,
      petId: draft.petId,
      startsAt: slot.startsAt,
      professionalId: professionalIdOf(professional),
      customerNote: getValues('customerNote').trim() || null,
    };
    let isBooked = false;
    let outcome = { isLeaving: false, focusNote: false };
    void mutation
      .mutateAsync(input)
      .then((appointment) => {
        isBooked = true;
        onBooked(appointment.id);
      })
      .catch((failure: unknown) => {
        outcome = handleError(failure);
      })
      .finally(() => {
        // A observação é pessoal: nada fica no cache de mutations
        mutation.reset();
        // Agendado: o fluxo está saindo e a trava segue presa (a navegação roda em transição)
        if (isBooked) return;
        // Qualquer erro solta a trava, também os que levam ao passo 1 ou 2: a tela segue montada e o passo 3 volta
        isSubmittingRef.current = false;
        flushSync(() => setIsSubmitting(false));
        if (outcome.isLeaving) return;
        if (outcome.focusNote) setFocus('customerNote');
        else if (!document.activeElement || document.activeElement === document.body) confirmFocusRef.current?.focus();
      });
  };

  return {
    view,
    note: {
      ...note,
      error: formState.errors.customerNote?.message,
      counter: characterCountLabel(noteLength, CUSTOMER_NOTE_MAX),
    },
    limitAnnouncement: limit.message,
    statusMessage: isSubmitting ? CONFIRMING_ANNOUNCEMENT : '',
    isSubmitting,
    submit,
    error,
    chooseOtherTime: flow.chooseOtherTime,
    choosePet: () => {
      invalidate.pets();
      flow.petGone();
    },
    backToStore: flow.leave,
  };
}

export type BookingConfirmStep = ReturnType<typeof useBookingConfirmStep>;

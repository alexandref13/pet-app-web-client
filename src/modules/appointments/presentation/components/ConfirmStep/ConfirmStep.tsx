import type { ChangeEventHandler, FocusEventHandler, FormEventHandler, Ref } from 'react';

import { TextAreaField } from '@/shared/components/TextAreaField/TextAreaField';

import type { ConfirmSummaryView } from '../../../service/appointment-formatters';
import {
  CUSTOMER_NOTE_HINT,
  CUSTOMER_NOTE_LABEL,
  CUSTOMER_NOTE_MAX,
  CUSTOMER_NOTE_PLACEHOLDER,
} from '../../../service/booking-confirm-copy';
import type { ConfirmError } from '../../../service/confirm-error';
import { BookingErrorBlock } from '../BookingErrorBlock/BookingErrorBlock';
import { ConfirmSummaryCard } from '../ConfirmSummaryCard/ConfirmSummaryCard';

import styles from './ConfirmStep.module.css';

export type ConfirmNoteField = {
  name: string;
  onChange: ChangeEventHandler<HTMLTextAreaElement>;
  onBlur: FocusEventHandler<HTMLTextAreaElement>;
  ref: Ref<HTMLTextAreaElement>;
  error?: string;
  counter: string;
};

type ConfirmStepProps = {
  // Os dois "Confirmar" (barra e coluna) enviam este formulário pelo atributo form
  formId: string;
  view: ConfirmSummaryView | null;
  changeTo: string;
  note: ConfirmNoteField;
  onSubmit: FormEventHandler<HTMLFormElement>;
  limitAnnouncement: string;
  statusMessage: string;
  error: ConfirmError | null;
  conflictTo: string | null;
  storeTo: string;
  agendaTo: string;
  onChooseTime: () => void;
  onChoosePet: () => void;
  onBackToStore: () => void;
};

// Passo 3 (design v1 frame 07): cartão do resumo, observação para a loja e o erro em linha no fim do conteúdo. Os
// botões de envio ficam na barra de ação (< 1024) e na coluna do resumo (≥ 1024), fora deste componente
export function ConfirmStep({
  formId,
  view,
  changeTo,
  note,
  onSubmit,
  limitAnnouncement,
  statusMessage,
  error,
  conflictTo,
  storeTo,
  agendaTo,
  onChooseTime,
  onChoosePet,
  onBackToStore,
}: ConfirmStepProps) {
  const { error: noteError, counter, ...noteInput } = note;
  return (
    <div className={styles.step}>
      {view ? <ConfirmSummaryCard view={view} changeTo={changeTo} /> : null}
      {/* Enter na observação quebra a linha (textarea): só os botões enviam */}
      <form id={formId} className={styles.form} onSubmit={onSubmit} noValidate>
        <TextAreaField
          {...noteInput}
          label={CUSTOMER_NOTE_LABEL}
          hint={CUSTOMER_NOTE_HINT}
          counter={counter}
          placeholder={CUSTOMER_NOTE_PLACEHOLDER}
          maxLength={CUSTOMER_NOTE_MAX}
          error={noteError}
        />
      </form>
      {/* Regiões sempre montadas: o texto entra depois (limite da observação e envio em andamento) */}
      <p role="status" className="visually-hidden">
        {limitAnnouncement}
      </p>
      <p role="status" className="visually-hidden">
        {statusMessage}
      </p>
      {error ? (
        <BookingErrorBlock
          message={error.message}
          action={error.action}
          conflictTo={conflictTo}
          storeTo={storeTo}
          agendaTo={agendaTo}
          onChooseTime={onChooseTime}
          onChoosePet={onChoosePet}
          onBackToStore={onBackToStore}
        />
      ) : null}
    </div>
  );
}

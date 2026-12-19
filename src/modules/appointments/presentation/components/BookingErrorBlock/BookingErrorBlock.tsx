import { useEffect, useRef, type MouseEvent } from 'react';

import { Button } from '@/shared/components/Button/Button';
import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { FormAlert } from '@/shared/components/FormAlert/FormAlert';

import { BACK_TO_STORE_LABEL } from '../../../service/booking-copy';
import {
  CHOOSE_OTHER_PET_LABEL,
  CHOOSE_OTHER_TIME_LABEL,
  VIEW_AGENDA_LABEL,
  VIEW_APPOINTMENT_LABEL,
} from '../../../service/booking-confirm-copy';
import type { ConfirmErrorAction } from '../../../service/confirm-error';

import styles from './BookingErrorBlock.module.css';

type BookingErrorBlockProps = {
  message: string;
  action: ConfirmErrorAction | null;
  // "Ver agendamento" (conflito do pet), só quando o corpo do 409 trouxe o id
  conflictTo: string | null;
  storeTo: string;
  agendaTo: string;
  onChooseTime: () => void;
  onChoosePet: () => void;
  onBackToStore: () => void;
};

function isPlainLeftClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

// Erro do confirmar num bloco só, no fim do conteúdo (acima da barra de ação): o FormAlert anuncia e o bloco rola
// para a vista; as ações levam ao que resolve
export function BookingErrorBlock({
  message,
  action,
  conflictTo,
  storeTo,
  agendaTo,
  onChooseTime,
  onChoosePet,
  onBackToStore,
}: BookingErrorBlockProps) {
  const blockRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // jsdom não tem scrollIntoView
    blockRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [message]);

  return (
    <div ref={blockRef} className={styles.block}>
      <FormAlert tone="error" message={message} />
      {action ? (
        <div className={styles.actions}>
          {action === 'chooseTime' ? (
            <Button variant="secondary" label={CHOOSE_OTHER_TIME_LABEL} onClick={onChooseTime} />
          ) : null}
          {action === 'chooseTime' && conflictTo ? (
            <ButtonLink variant="quiet" to={conflictTo} label={VIEW_APPOINTMENT_LABEL} />
          ) : null}
          {action === 'choosePet' ? (
            <Button variant="secondary" label={CHOOSE_OTHER_PET_LABEL} onClick={onChoosePet} />
          ) : null}
          {action === 'backToStore' ? (
            <ButtonLink
              variant="secondary"
              to={storeTo}
              label={BACK_TO_STORE_LABEL}
              onClick={(event) => {
                // Ctrl/⌘/Shift/Alt/meio abre outra aba: este fluxo continua e o rascunho fica
                if (isPlainLeftClick(event)) onBackToStore();
              }}
            />
          ) : null}
          {action === 'viewAgenda' ? <ButtonLink variant="secondary" to={agendaTo} label={VIEW_AGENDA_LABEL} /> : null}
        </div>
      ) : null}
    </div>
  );
}

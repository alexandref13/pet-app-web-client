import { useId, useRef } from 'react';

import { Button } from '@/shared/components/Button/Button';
import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { Dialog } from '@/shared/components/Dialog/Dialog';
import type { LoginPromptLink } from '@/shared/components/LoginPrompt/LoginPrompt';
import {
  LOGIN_PROMPT_COPY,
  LOGIN_PROMPT_DISMISS,
  LOGIN_PROMPT_LOGIN,
  LOGIN_PROMPT_REGISTER,
  LOGIN_PROMPT_TITLE,
  type LoginPromptReason,
} from '@/shared/helpers/login-prompt';

import styles from './LoginPromptDialog.module.css';

export type LoginPromptDialogProps = {
  isOpen: boolean;
  reason: LoginPromptReason;
  onClose: () => void;
  loginLink: LoginPromptLink;
  registerLink: LoginPromptLink;
};

// Convite das ações bloqueadas (WC-016): folha inferior < 768, diálogo centralizado ≥ 768. Título h2 nomeia o
// diálogo e a mensagem o descreve; foco inicial em Entrar; Esc, fundo e "Agora não" fecham e o foco volta a quem abriu.
export function LoginPromptDialog({ isOpen, reason, onClose, loginLink, registerLink }: LoginPromptDialogProps) {
  const messageId = useId();
  const loginRef = useRef<HTMLAnchorElement>(null);

  return (
    <Dialog
      isOpen={isOpen}
      title={LOGIN_PROMPT_TITLE}
      variant="sheet"
      descriptionId={messageId}
      onClose={onClose}
      closeOnBackdropClick
      initialFocusRef={loginRef}
    >
      <p id={messageId} className={styles.message}>
        {LOGIN_PROMPT_COPY[reason]}
      </p>
      <div className={styles.actions}>
        <ButtonLink ref={loginRef} {...loginLink} label={LOGIN_PROMPT_LOGIN} variant="primary" />
        <ButtonLink {...registerLink} label={LOGIN_PROMPT_REGISTER} variant="secondary" />
        <Button label={LOGIN_PROMPT_DISMISS} variant="quiet" onClick={onClose} />
      </div>
    </Dialog>
  );
}

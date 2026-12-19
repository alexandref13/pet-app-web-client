import type { LinkProps } from 'react-router';

import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { EmptyState } from '@/shared/components/EmptyState/EmptyState';
import { UserIcon } from '@/shared/components/Icon/icons';
import {
  LOGIN_PROMPT_COPY,
  LOGIN_PROMPT_LOGIN,
  LOGIN_PROMPT_REGISTER,
  LOGIN_PROMPT_TITLE,
  type LoginPromptReason,
} from '@/shared/helpers/login-prompt';

import styles from './LoginPrompt.module.css';

// Destino de cada botão (caminho + estado com a página de origem); o componente não conhece as rotas
export type LoginPromptLink = Pick<LinkProps, 'to' | 'state'>;

type LoginPromptProps = {
  reason: LoginPromptReason;
  loginLink: LoginPromptLink;
  registerLink: LoginPromptLink;
  // Cartão dentro de outra página (Início); sem compact ocupa o conteúdo da página
  compact?: boolean;
  headingLevel?: 2 | 3;
};

// Convite inline do visitante (MOB-033): título, mensagem, "Entrar" (primário) e "Criar conta" (secundário).
// Os dois são links (<a href>): levam a outra página. Empilhados no celular, lado a lado a partir de 768.
export function LoginPrompt({ reason, loginLink, registerLink, compact = false, headingLevel = 2 }: LoginPromptProps) {
  return (
    <div className={compact ? styles.compact : styles.prompt}>
      <EmptyState
        icon={<UserIcon />}
        title={LOGIN_PROMPT_TITLE}
        description={LOGIN_PROMPT_COPY[reason]}
        headingLevel={headingLevel}
        action={
          <div className={styles.actions}>
            <ButtonLink {...loginLink} label={LOGIN_PROMPT_LOGIN} variant="primary" />
            <ButtonLink {...registerLink} label={LOGIN_PROMPT_REGISTER} variant="secondary" />
          </div>
        }
      />
    </div>
  );
}

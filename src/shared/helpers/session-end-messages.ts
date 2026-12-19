import type { SessionEndReason } from '@/data/models/session-end-reason';

export const SESSION_EXPIRED_NOTICE = 'Sessão expirada. Faça login novamente.';

// Aviso de fim de sessão (Início do visitante e, por segurança, Entrar)
export const SESSION_END_MESSAGES: Record<SessionEndReason, string> = {
  expired: SESSION_EXPIRED_NOTICE,
};

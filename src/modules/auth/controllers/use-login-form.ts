import { useRef, useState, type FormEvent } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation } from 'react-router';

import type { SessionEndReason } from '@/data/models/session-end-reason';
import { applyApiFieldErrors } from '@/shared/helpers/apply-api-field-errors';
import { getErrorMessageWithRetry } from '@/shared/helpers/get-error-message';
import { useSessionStore } from '@/store/use-session-store';

import type { LoginInput } from '../data/models/login-input';
import { useLoginMutation } from '../data/queries/use-login-mutation';
import { validateEmail, validateLoginPassword } from '../service/auth-validation';

export const SESSION_EXPIRED_NOTICE = 'Sessão expirada. Faça login novamente.';

const SESSION_END_MESSAGES: Record<SessionEndReason, string> = {
  expired: SESSION_EXPIRED_NOTICE,
};

// Volta do cadastro quando o login automático falhou: e-mail preenchido + aviso (estado de navegação, só memória)
export type LoginLocationState = { email?: string; notice?: string };

function readLoginState(state: unknown): LoginLocationState {
  if (typeof state !== 'object' || state === null) return {};
  const { email, notice } = state as Record<string, unknown>;
  return {
    email: typeof email === 'string' ? email : undefined,
    notice: typeof notice === 'string' ? notice : undefined,
  };
}

const LOGIN_FIELDS = ['email', 'password'] as const;

export function useLoginForm() {
  const prefill = readLoginState(useLocation().state);
  const { register, handleSubmit, setError, setFocus, getFieldState, formState } = useForm<LoginInput>({
    defaultValues: { email: prefill.email ?? '', password: '' },
  });
  const login = useLoginMutation();
  const endReason = useSessionStore((state) => state.endReason);
  const dismissEndReason = useSessionStore((state) => state.dismissEndReason);
  const [formError, setFormError] = useState<string | null>(null);
  const [isPrefillNoticeDismissed, setIsPrefillNoticeDismissed] = useState(false);
  // RHF isSubmitting não bloqueia dois cliques no mesmo lote: o ref sim
  const isSubmittingRef = useRef(false);

  const fields = {
    email: register('email', { validate: validateEmail }),
    password: register('password', { validate: validateLoginPassword }),
  };

  const handleValidSubmit = handleSubmit(async (values) => {
    setFormError(null);
    dismissEndReason();
    setIsPrefillNoticeDismissed(true);
    try {
      await login.mutateAsync(values);
    } catch (error) {
      if (applyApiFieldErrors(error, setError, LOGIN_FIELDS)) {
        const firstInvalid = LOGIN_FIELDS.find((field) => getFieldState(field).error !== undefined);
        if (firstInvalid) setFocus(firstInvalid);
      } else {
        setFormError(getErrorMessageWithRetry(error));
      }
    } finally {
      // A senha não fica no cache de mutations
      login.reset();
    }
  });

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    void handleValidSubmit().finally(() => {
      isSubmittingRef.current = false;
    });
  };

  const prefillNotice = isPrefillNoticeDismissed ? null : (prefill.notice ?? null);
  return {
    fields,
    errors: formState.errors,
    submit,
    isSubmitting: formState.isSubmitting,
    formError,
    notice: endReason ? SESSION_END_MESSAGES[endReason] : prefillNotice,
    // Com o e-mail já preenchido, o foco começa na senha
    focusPassword: Boolean(prefill.email),
  };
}

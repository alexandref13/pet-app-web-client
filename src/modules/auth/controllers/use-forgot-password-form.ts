import { useRef, useState, type FormEvent } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router';

import { paths } from '@/navigation/paths';
import { applyApiFieldErrors } from '@/shared/helpers/apply-api-field-errors';
import { getErrorMessageWithRetry } from '@/shared/helpers/get-error-message';

import { useRequestPasswordResetMutation } from '../data/queries/use-request-password-reset-mutation';
import { validateEmail } from '../service/auth-validation';

// Estado de navegação das etapas "e-mail" e "código": só e-mail e aviso (nunca código, token ou senha)
export type PasswordResetLocationState = { email?: string; notice?: string };

export function readPasswordResetState(state: unknown): PasswordResetLocationState {
  if (typeof state !== 'object' || state === null) return {};
  const { email, notice } = state as Record<string, unknown>;
  return {
    email: typeof email === 'string' && email !== '' ? email : undefined,
    notice: typeof notice === 'string' && notice !== '' ? notice : undefined,
  };
}

export type ForgotPasswordFormValues = { email: string };
const SERVER_FIELDS = ['email'] as const;

// Etapa 1: pede o código por e-mail. Volta aqui (com e-mail e aviso) quando o token é inválido ou a página recarrega.
export function useForgotPasswordForm() {
  const navigate = useNavigate();
  const location = useLocation();
  // Lido uma vez, ao abrir
  const [prefill] = useState(() => readPasswordResetState(location.state));
  const { register, handleSubmit, setError, setFocus, formState } = useForm<ForgotPasswordFormValues>({
    defaultValues: { email: prefill.email ?? '' },
  });
  const request = useRequestPasswordResetMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const [isNoticeDismissed, setIsNoticeDismissed] = useState(false);
  // RHF isSubmitting não bloqueia dois cliques no mesmo lote: o ref sim
  const isSubmittingRef = useRef(false);

  const fields = { email: register('email', { validate: validateEmail }) };

  const handleValidSubmit = handleSubmit(async ({ email }) => {
    setFormError(null);
    setIsNoticeDismissed(true);
    const trimmed = email.trim();
    let message: string;
    try {
      message = await request.mutateAsync(trimmed);
    } catch (error) {
      if (applyApiFieldErrors(error, setError, SERVER_FIELDS)) {
        setFocus('email');
      } else {
        setFormError(getErrorMessageWithRetry(error));
      }
      return;
    } finally {
      request.reset();
    }
    // 202 igual para qualquer e-mail (anti-enumeração): a tela seguinte é a mesma. Sem replace: Voltar volta aqui.
    const state: PasswordResetLocationState = { email: trimmed, notice: message };
    void navigate(paths.resetCode, { state });
  });

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    void handleValidSubmit().finally(() => {
      isSubmittingRef.current = false;
    });
  };

  return {
    fields,
    errors: formState.errors,
    submit,
    isSubmitting: formState.isSubmitting,
    formError,
    notice: isNoticeDismissed ? null : (prefill.notice ?? null),
  };
}

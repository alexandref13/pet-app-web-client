import { useRef, useState, type FormEvent } from 'react';
import { useForm } from 'react-hook-form';

import { applyApiFieldErrors } from '@/shared/helpers/apply-api-field-errors';
import { getErrorMessageWithRetry, getRetryAfterSeconds } from '@/shared/helpers/get-error-message';
import { hasApiErrorCode, INVALID_VERIFICATION_CODE } from '@/shared/helpers/has-api-error-code';

import { normalizeCode, validateVerificationCode } from '../service/auth-validation';

import { useResendCountdown } from './use-resend-countdown';

export const CODE_ATTEMPTS_HINT = 'Depois de 5 tentativas erradas, peça um novo código.';
const SERVER_FIELDS = ['code'] as const;

export type CodeFormValues = { code: string };

type UseCodeFormParams = {
  // Envia o código já normalizado; lança ApiError em falha
  submitCode: (code: string) => Promise<void>;
  // Reenvia e devolve a mensagem do 202
  resendCode: () => Promise<string>;
  // A espera de 60 s só começa se um código acabou de ser enviado
  codeJustSent?: boolean;
  now?: () => number;
};

// Base de "digite o código" (confirmar e-mail; depois, redefinir senha): código, reenvio com contagem, erros
export function useCodeForm({ submitCode, resendCode, codeJustSent = true, now }: UseCodeFormParams) {
  const { register, handleSubmit, setError, setFocus, formState } = useForm<CodeFormValues>({
    defaultValues: { code: '' },
  });
  const countdown = useResendCountdown({ now, initialSeconds: codeJustSent ? undefined : 0 });
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);
  const isSubmittingRef = useRef(false);
  const isResendingRef = useRef(false);

  const fields = { code: register('code', { validate: validateVerificationCode }) };

  const handleValidSubmit = handleSubmit(
    async ({ code }) => {
      setFormError(null);
      try {
        await submitCode(normalizeCode(code));
      } catch (error) {
        if (hasApiErrorCode(error, INVALID_VERIFICATION_CODE) && error instanceof Error) {
          setError('code', { type: 'server', message: error.message }, { shouldFocus: true });
        } else if (applyApiFieldErrors(error, setError, SERVER_FIELDS)) {
          setFocus('code');
        } else {
          setFormError(getErrorMessageWithRetry(error));
        }
      }
    },
    () => setFocus('code'),
  );

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    void handleValidSubmit().finally(() => {
      isSubmittingRef.current = false;
    });
  };

  const runResend = async () => {
    setFormError(null);
    setIsResending(true);
    try {
      setNotice(await resendCode());
      countdown.restart();
    } catch (error) {
      // 429: espera o Retry-After informado pelo backend; demais erros só mostram a mensagem
      setFormError(getErrorMessageWithRetry(error));
      const retryAfter = getRetryAfterSeconds(error);
      if (retryAfter) countdown.restart(retryAfter);
    } finally {
      setIsResending(false);
    }
  };

  const resend = () => {
    if (isResendingRef.current || countdown.isCoolingDown) return;
    isResendingRef.current = true;
    void runResend().finally(() => {
      isResendingRef.current = false;
    });
  };

  return {
    fields,
    errors: formState.errors,
    submit,
    isSubmitting: formState.isSubmitting,
    resend,
    isResending,
    secondsLeft: countdown.secondsLeft,
    isCoolingDown: countdown.isCoolingDown,
    resendAnnouncement: countdown.announcement,
    formError,
    notice,
  };
}

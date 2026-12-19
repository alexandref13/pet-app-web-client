import { useRef, useState, type FormEvent } from 'react';
import { useController, useForm } from 'react-hook-form';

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
  const { control, handleSubmit, setError, setFocus, setValue, clearErrors, formState } = useForm<CodeFormValues>({
    defaultValues: { code: '' },
    // Revalidar a cada dígito mostraria "deve ter 6 dígitos" enquanto o código novo é digitado; o erro some ao editar
    reValidateMode: 'onSubmit',
  });
  const { field } = useController({ control, name: 'code', rules: { validate: validateVerificationCode } });
  const countdown = useResendCountdown({ now, initialSeconds: codeJustSent ? undefined : 0 });
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);
  const isSubmittingRef = useRef(false);
  const isResendingRef = useRef(false);

  // Caixas do OtpField: valor controlado + ref com focus() (setFocus/setError do RHF)
  const codeField = {
    name: field.name,
    value: field.value,
    ref: field.ref,
    onBlur: field.onBlur,
    onChange: (value: string) => {
      clearErrors('code');
      field.onChange(value);
    },
  };

  const handleValidSubmit = handleSubmit(
    async ({ code }) => {
      setFormError(null);
      try {
        await submitCode(normalizeCode(code));
      } catch (error) {
        if (hasApiErrorCode(error, INVALID_VERIFICATION_CODE) && error instanceof Error) {
          // Código errado: as caixas são limpas e o foco volta à primeira (OtpField lê o DOM no focus())
          setValue('code', '');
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

  // Envio pelo botão/Enter (com evento) ou automático ao completar a 6ª caixa (sem evento). A trava por ref é a
  // mesma nos dois caminhos: completar as caixas durante um envio em andamento não envia de novo.
  const submit = (event?: FormEvent<HTMLFormElement>): void => {
    event?.preventDefault();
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
    codeField,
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

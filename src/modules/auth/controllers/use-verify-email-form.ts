import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { useMeQuery } from '@/data/queries/use-me-query';
import { paths } from '@/navigation/paths';
import type { VerifyEmailLocationState } from '@/navigation/AfterSignInRedirect';
import { getErrorMessage } from '@/shared/helpers/get-error-message';

import { useConfirmEmailMutation } from '../data/queries/use-confirm-email-mutation';
import { useResendVerificationMutation } from '../data/queries/use-resend-verification-mutation';

import { useCodeForm } from './use-code-form';

export const EMAIL_CONFIRMED_MESSAGE = 'E-mail confirmado.';

function readCodeJustSent(state: unknown): boolean {
  return typeof state === 'object' && state !== null && (state as VerifyEmailLocationState).codeJustSent === true;
}

type UseVerifyEmailFormParams = {
  now?: () => number;
};

// O e-mail vem do GET /me: a mesma página serve logo após o cadastro (código recém-enviado, espera de 60 s)
// e a partir do Início/Conta (reenvio liberado)
export function useVerifyEmailForm({ now }: UseVerifyEmailFormParams = {}) {
  const navigate = useNavigate();
  const location = useLocation();
  // Lido uma vez, ao abrir (a espera não reinicia a cada render)
  const [codeJustSent] = useState(() => readCodeJustSent(location.state));
  const me = useMeQuery();
  const confirm = useConfirmEmailMutation();
  const resend = useResendVerificationMutation();
  const [isConfirmed, setIsConfirmed] = useState(false);
  const email = me.data?.email ?? '';

  const form = useCodeForm({
    now,
    codeJustSent,
    submitCode: async (code) => {
      try {
        await confirm.mutateAsync({ email, code });
      } finally {
        // O código não fica nas variáveis da mutation
        confirm.reset();
      }
      setIsConfirmed(true);
    },
    resendCode: () => resend.mutateAsync(email),
  });

  return {
    ...form,
    email,
    isLoading: me.isPending,
    isLoadError: me.isError && !me.data,
    loadErrorMessage: getErrorMessage(me.error),
    retry: () => void me.refetch(),
    // Já confirmado antes de abrir (ou acabou de confirmar): mostra o sucesso, sem formulário
    isConfirmed: isConfirmed || me.data?.isEmailVerified === true,
    goHome: () => void navigate(paths.home, { replace: true }),
  };
}

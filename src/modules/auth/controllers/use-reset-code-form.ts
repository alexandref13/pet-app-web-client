import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { paths } from '@/navigation/paths';

import type { ResetGrant } from '../data/models/password-reset';
import { useRequestPasswordResetMutation } from '../data/queries/use-request-password-reset-mutation';
import { useVerifyResetCodeMutation } from '../data/queries/use-verify-reset-code-mutation';

import { useCodeForm } from './use-code-form';
import { readPasswordResetState } from './use-forgot-password-form';
import { usePasswordResetFlow } from './use-password-reset-flow';

type UseResetCodeFormParams = {
  now?: () => number;
};

// Etapa 2: código de 6 dígitos (mesma base do confirmar e-mail). E-mail e aviso do 202 vêm do estado de navegação;
// o reset_token devolvido vai só para o estado do fluxo, e a etapa é substituída (Voltar não reabre o código gasto).
export function useResetCodeForm({ now }: UseResetCodeFormParams = {}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [{ email = '', notice: sentNotice = null }] = useState(() => readPasswordResetState(location.state));
  const { setGrant } = usePasswordResetFlow();
  const verify = useVerifyResetCodeMutation();
  const request = useRequestPasswordResetMutation();

  const form = useCodeForm({
    now,
    // A tela abre logo após o pedido do código: o reenvio começa em espera
    codeJustSent: true,
    submitCode: async (code) => {
      let grant: ResetGrant;
      try {
        grant = await verify.mutateAsync({ email, code });
      } finally {
        // O código e o reset_token não ficam no cache de mutations
        verify.reset();
      }
      setGrant({ email, ...grant });
      void navigate(paths.newPassword, { replace: true });
    },
    // Reenviar = pedir um novo código (mesmo 202 genérico)
    resendCode: async () => {
      try {
        return await request.mutateAsync(email);
      } finally {
        request.reset();
      }
    },
  });

  return {
    ...form,
    email,
    // Aviso mais recente: o do reenvio, senão o do pedido na etapa anterior
    notice: form.notice ?? sentNotice,
    // Aberta sem e-mail (URL direta): volta para a etapa 1
    hasEmail: email !== '',
  };
}

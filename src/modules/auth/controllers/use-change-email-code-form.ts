import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { paths } from '@/navigation/paths';
import { EMAIL_ALREADY_IN_USE, hasApiErrorCode, hasApiErrorStatus } from '@/shared/helpers/has-api-error-code';

import { useConfirmEmailChangeMutation } from '../data/queries/use-confirm-email-change-mutation';
import { useResendEmailChangeMutation } from '../data/queries/use-resend-email-change-mutation';

import { readChangeEmailState, type ChangeEmailLocationState } from './use-change-email-form';
import { useCodeForm } from './use-code-form';

export const EMAIL_CHANGED_NOTICE = 'E-mail alterado.';
// 503 no confirm: o código foi gasto (contrato), é preciso pedir outro com a senha
export const CODE_SPENT_MESSAGE =
  'Não foi possível concluir a troca agora. Informe o novo e-mail e a senha para receber outro código.';
const SERVICE_UNAVAILABLE_STATUS = 503;

type UseChangeEmailCodeFormParams = {
  now?: () => number;
};

// Passo 2 (POST /me/email-change/confirm): código enviado ao novo endereço. O sucesso inicia a sessão nova no
// repositório (os tokens nunca passam por aqui), espera o /me novo e substitui a etapa pela Conta.
export function useChangeEmailCodeForm({ now }: UseChangeEmailCodeFormParams = {}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [{ newEmail = '', notice: sentNotice = null }] = useState(() => readChangeEmailState(location.state));
  const confirm = useConfirmEmailChangeMutation();
  const resend = useResendEmailChangeMutation();

  // 409 e 503 gastam o código: recomeçar no passo 1 com a mensagem (campos vazios)
  const backToStart = (errorMessage: string): void => {
    const state: ChangeEmailLocationState = { errorMessage };
    void navigate(paths.accountEmail, { replace: true, state });
  };

  const form = useCodeForm({
    now,
    // A página abre logo após o pedido do código: o reenvio começa em espera
    codeJustSent: true,
    submitCode: async (code) => {
      try {
        await confirm.mutateAsync(code);
      } catch (error) {
        if (hasApiErrorCode(error, EMAIL_ALREADY_IN_USE) && error instanceof Error) {
          backToStart(error.message);
          return;
        }
        if (hasApiErrorStatus(error, SERVICE_UNAVAILABLE_STATUS)) {
          backToStart(CODE_SPENT_MESSAGE);
          return;
        }
        // INVALID_VERIFICATION_CODE, 422 code, 429 e demais: tratados pelo useCodeForm
        throw error;
      } finally {
        // O código não fica nas variáveis da mutation
        confirm.reset();
      }
      // Voltar não reabre o código gasto
      void navigate(paths.account, { replace: true, state: { notice: EMAIL_CHANGED_NOTICE } });
    },
    resendCode: async () => {
      try {
        return await resend.mutateAsync();
      } finally {
        resend.reset();
      }
    },
  });

  return {
    ...form,
    newEmail,
    // Aviso mais recente: o do reenvio, senão o do pedido no passo 1
    notice: form.notice ?? sentNotice,
    // Aberta sem o novo e-mail (URL direta): volta para o passo 1
    hasEmail: newEmail !== '',
    // "Usar outro e-mail": passo 1 com o endereço já digitado (a senha volta vazia)
    otherEmailState: { newEmail } satisfies ChangeEmailLocationState,
  };
}

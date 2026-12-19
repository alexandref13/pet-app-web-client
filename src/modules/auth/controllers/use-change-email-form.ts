import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router';

import { useMeQuery } from '@/data/queries/use-me-query';
import { paths } from '@/navigation/paths';
import { applyApiFieldErrors } from '@/shared/helpers/apply-api-field-errors';
import { getErrorMessage, getErrorMessageWithRetry } from '@/shared/helpers/get-error-message';

import { useRequestEmailChangeMutation } from '../data/queries/use-request-email-change-mutation';
import { validateCurrentPassword, validateNewEmail } from '../service/auth-validation';

// Estado de navegação entre os passos da troca de e-mail. Nunca leva a senha, o código nem tokens:
// passo 1 → 2: { newEmail, notice } · "Usar outro e-mail": { newEmail } · 409/503 no passo 2: { errorMessage }
export type ChangeEmailLocationState = {
  newEmail?: string;
  notice?: string;
  errorMessage?: string;
};

function readText(value: unknown): string | undefined {
  return typeof value === 'string' && value !== '' ? value : undefined;
}

export function readChangeEmailState(state: unknown): ChangeEmailLocationState {
  if (typeof state !== 'object' || state === null) return {};
  const { newEmail, notice, errorMessage } = state as Record<string, unknown>;
  return { newEmail: readText(newEmail), notice: readText(notice), errorMessage: readText(errorMessage) };
}

function hasChangeEmailState(state: unknown): boolean {
  return Object.values(readChangeEmailState(state)).some((value) => value !== undefined);
}

export type ChangeEmailFormValues = { newEmail: string; currentPassword: string };
// Ordem dos campos na tela (foco no primeiro com erro do 422)
const CHANGE_EMAIL_FIELDS = ['newEmail', 'currentPassword'] as const;

// Passo 1 (POST /me/email-change): novo e-mail + senha atual → código no novo endereço. Dono do /me (e-mail atual).
// 422 vai para os campos; 429 (5 senhas erradas em 15 min, somadas às do Alterar senha) e 503 para o alerta.
export function useChangeEmailForm() {
  const navigate = useNavigate();
  const location = useLocation();
  // Lido uma vez, ao abrir: pré-preenchimento ("Usar outro e-mail") ou a mensagem da volta do passo 2
  const [initial] = useState(() => readChangeEmailState(location.state));
  const me = useMeQuery();
  const currentEmail = me.data?.email ?? '';
  const request = useRequestEmailChangeMutation();
  const { register, handleSubmit, setError, setFocus, setValue, getFieldState, formState } = useForm<ChangeEmailFormValues>({
    defaultValues: { newEmail: initial.newEmail ?? '', currentPassword: '' },
  });
  const [formError, setFormError] = useState<string | null>(initial.errorMessage ?? null);
  // RHF isSubmitting não bloqueia dois cliques no mesmo lote: o ref sim
  const isSubmittingRef = useRef(false);

  // Tira o estado do histórico: recarregar ou voltar não repete a mensagem nem o pré-preenchimento
  useEffect(() => {
    if (hasChangeEmailState(location.state)) {
      void navigate({ pathname: location.pathname, search: location.search }, { replace: true, state: null });
    }
  }, [location.state, location.pathname, location.search, navigate]);

  const rules = useMemo(
    () => ({
      newEmail: { validate: (value: string) => validateNewEmail(value, currentEmail) },
      currentPassword: { validate: validateCurrentPassword },
    }),
    [currentEmail],
  );

  const fields = {
    newEmail: register('newEmail', rules.newEmail),
    currentPassword: register('currentPassword', rules.currentPassword),
  };

  const focusFirstInvalid = (): void => {
    const first = CHANGE_EMAIL_FIELDS.find((field) => getFieldState(field).error !== undefined);
    if (first) setFocus(first);
  };

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    // Qualquer novo envio começa sem o alerta do anterior (mesmo que a validação do cliente falhe)
    setFormError(null);
    // Código enviado: a página sai e a guarda continua presa até lá
    let isLeaving = false;
    const handleValidSubmit = handleSubmit(async ({ newEmail, currentPassword }) => {
      const trimmed = newEmail.trim();
      let notice: string;
      try {
        // 202 igual para e-mail livre ou em uso (não revela se o endereço existe)
        notice = await request.mutateAsync({ newEmail: trimmed, currentPassword });
      } catch (error) {
        if (applyApiFieldErrors(error, setError, CHANGE_EMAIL_FIELDS)) focusFirstInvalid();
        else setFormError(getErrorMessageWithRetry(error));
        return;
      } finally {
        // A senha atual não fica nas variáveis da mutation enquanto a página segue montada
        request.reset();
      }
      // Só a senha é limpa; o novo e-mail segue para o passo 2 pelo estado de navegação
      setValue('currentPassword', '');
      isLeaving = true;
      const state: ChangeEmailLocationState = { newEmail: trimmed, notice };
      void navigate(paths.accountEmailCode, { state });
    });
    void handleValidSubmit().finally(() => {
      if (!isLeaving) isSubmittingRef.current = false;
    });
  };

  return {
    fields,
    errors: formState.errors,
    submit,
    isSubmitting: formState.isSubmitting,
    formError,
    currentEmail,
    // Volta do passo 2 (mensagem ou "Usar outro e-mail"): o foco começa no novo e-mail
    focusNewEmail: initial.errorMessage !== undefined || initial.newEmail !== undefined,
    isLoading: me.isPending,
    // Erro só sem dados: um refetch em segundo plano que falha mantém o formulário na tela
    isLoadError: me.isError && me.data === undefined,
    loadErrorMessage: getErrorMessage(me.error),
    retry: () => void me.refetch(),
  };
}

export type ChangeEmailFormController = ReturnType<typeof useChangeEmailForm>;

import { useRef, useState, type FormEvent } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';

import { paths } from '@/navigation/paths';
import { applyApiFieldErrors } from '@/shared/helpers/apply-api-field-errors';
import { getErrorMessageWithRetry } from '@/shared/helpers/get-error-message';
import { hasApiErrorCode, hasApiErrorField, INVALID_RESET_TOKEN } from '@/shared/helpers/has-api-error-code';

import { useConfirmPasswordResetMutation } from '../data/queries/use-confirm-password-reset-mutation';
import { validateNewPassword, validateNewPasswordConfirmation } from '../service/auth-validation';

import type { PasswordResetLocationState } from './use-forgot-password-form';
import type { LoginLocationState } from './use-login-form';
import { usePasswordResetFlow } from './use-password-reset-flow';

export const PASSWORD_CHANGED_NOTICE = 'Senha alterada. Entre com a nova senha.';
export const INVALID_RESET_NOTICE = 'Link de redefinição inválido ou expirado. Solicite um novo código.';
export const RESET_RESTART_NOTICE = 'Por segurança, peça um novo código para redefinir a senha.';

export type NewPasswordFormValues = { newPassword: string; newPasswordConfirmation: string };
const SERVER_FIELDS = ['newPassword', 'newPasswordConfirmation'] as const;
const RESET_TOKEN_FIELD = 'reset_token';

type UseNewPasswordFormParams = {
  now?: () => number;
};

// Etapa 3: nova senha com o reset_token guardado só no estado do fluxo
export function useNewPasswordForm({ now = Date.now }: UseNewPasswordFormParams = {}) {
  const navigate = useNavigate();
  const { grant, clearGrant } = usePasswordResetFlow();
  // Decidido uma vez, ao montar: recarregar ou abrir a URL direto não tem concessão. Limpar a concessão depois do
  // sucesso não pode redirecionar para a etapa 1 antes de a rota trocar para Entrar.
  const [hasGrantOnMount] = useState(() => grant !== null);
  const { register, handleSubmit, setError, setFocus, getFieldState, formState } = useForm<NewPasswordFormValues>({
    defaultValues: { newPassword: '', newPasswordConfirmation: '' },
  });
  const confirm = useConfirmPasswordResetMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const isSubmittingRef = useRef(false);

  const fields = {
    newPassword: register('newPassword', { validate: validateNewPassword }),
    newPasswordConfirmation: register('newPasswordConfirmation', {
      validate: (value, values) => validateNewPasswordConfirmation(value, values.newPassword),
    }),
  };

  const restart = (notice: string) => {
    const state: PasswordResetLocationState = { email: grant?.email, notice };
    clearGrant();
    void navigate(paths.forgotPassword, { replace: true, state });
  };

  const handleValidSubmit = handleSubmit(async ({ newPassword, newPasswordConfirmation }) => {
    setFormError(null);
    // reset_token vale 10 min: vencido no navegador → recomeça sem gastar requisição
    if (!grant || now() >= grant.expiresAt) {
      restart(INVALID_RESET_NOTICE);
      return;
    }
    try {
      await confirm.mutateAsync({ resetToken: grant.resetToken, newPassword, newPasswordConfirmation });
    } catch (error) {
      if (hasApiErrorCode(error, INVALID_RESET_TOKEN)) {
        restart(INVALID_RESET_NOTICE);
      } else if (applyApiFieldErrors(error, setError, SERVER_FIELDS)) {
        const firstInvalid = SERVER_FIELDS.find((field) => getFieldState(field).error !== undefined);
        if (firstInvalid) setFocus(firstInvalid);
      } else if (hasApiErrorField(error, RESET_TOKEN_FIELD)) {
        // 422 só no reset_token: o token não serve mais
        restart(INVALID_RESET_NOTICE);
      } else {
        setFormError(getErrorMessageWithRetry(error));
      }
      return;
    } finally {
      // reset_token e senha não ficam no cache de mutations enquanto a página segue montada
      confirm.reset();
    }
    const state: LoginLocationState = { email: grant.email, notice: PASSWORD_CHANGED_NOTICE };
    clearGrant();
    void navigate(paths.login, { replace: true, state });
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
    email: grant?.email ?? '',
    hasGrant: hasGrantOnMount,
  };
}

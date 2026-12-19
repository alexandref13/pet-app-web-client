import { useRef, useState, type FormEvent } from 'react';
import { useForm } from 'react-hook-form';

import { applyApiFieldErrors } from '@/shared/helpers/apply-api-field-errors';
import { getErrorMessageWithRetry } from '@/shared/helpers/get-error-message';
import { validateNewPassword, validateNewPasswordConfirmation } from '@/shared/validation/person-validation';

import { useChangePasswordMutation } from '../data/queries/use-change-password-mutation';
import {
  CHANGE_PASSWORD_FIELDS,
  EMPTY_CHANGE_PASSWORD_VALUES,
  toPasswordChangeInput,
  type ChangePasswordFormValues,
} from '../service/profile-form-mapper';

export const CURRENT_PASSWORD_REQUIRED = 'Informe a senha atual.';

function validateCurrentPassword(value: string): true | string {
  // Nunca aparada: espaços fazem parte da senha
  return value ? true : CURRENT_PASSWORD_REQUIRED;
}

type UseChangePasswordFormParams = {
  // Senha trocada: a sessão nova já está valendo (iniciada no repositório)
  onChanged: () => void;
};

// Alterar senha (PUT /me/password): o sucesso devolve uma sessão nova, sem sair. 422 "Senha atual incorreta." vai
// para o campo; 429 (5 erros em 15 min) e 503 vão para o alerta com a espera.
export function useChangePasswordForm({ onChanged }: UseChangePasswordFormParams) {
  const change = useChangePasswordMutation();
  const { register, handleSubmit, setError, setFocus, getFieldState, formState } = useForm<ChangePasswordFormValues>({
    defaultValues: EMPTY_CHANGE_PASSWORD_VALUES,
  });
  const [formError, setFormError] = useState<string | null>(null);
  const isSubmittingRef = useRef(false);

  const fields = {
    currentPassword: register('currentPassword', { validate: validateCurrentPassword }),
    newPassword: register('newPassword', { validate: validateNewPassword }),
    newPasswordConfirmation: register('newPasswordConfirmation', {
      validate: (value, form) => validateNewPasswordConfirmation(value, form.newPassword),
    }),
  };

  const focusFirstInvalid = (): void => {
    const first = CHANGE_PASSWORD_FIELDS.find((field) => getFieldState(field).error !== undefined);
    if (first) setFocus(first);
  };

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    // Qualquer novo envio começa sem o alerta do anterior (mesmo que a validação do cliente falhe)
    setFormError(null);
    // Senha trocada: a página sai (navegação em transição) e a guarda continua presa até lá
    let isLeaving = false;
    const handleValidSubmit = handleSubmit(async (values) => {
      try {
        await change.mutateAsync(toPasswordChangeInput(values));
      } catch (error) {
        if (applyApiFieldErrors(error, setError, CHANGE_PASSWORD_FIELDS)) focusFirstInvalid();
        else setFormError(getErrorMessageWithRetry(error));
        return;
      } finally {
        // As senhas não ficam nas variáveis da mutation enquanto a página segue montada
        change.reset();
      }
      isLeaving = true;
      onChanged();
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
  };
}

export type ChangePasswordFormController = ReturnType<typeof useChangePasswordForm>;

import { useRef, useState, type FormEvent } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router';

import { paths } from '@/navigation/paths';
import { readReturnPath, toReturnPathState } from '@/navigation/return-path';
import { applyApiFieldErrors } from '@/shared/helpers/apply-api-field-errors';
import { getErrorMessageWithRetry } from '@/shared/helpers/get-error-message';
import { hasApiErrorCode, INVALID_CREDENTIALS } from '@/shared/helpers/has-api-error-code';
import { useEmailVerificationPromptStore } from '@/store/use-email-verification-prompt-store';

import { useLoginMutation } from '../data/queries/use-login-mutation';
import { useRegisterMutation } from '../data/queries/use-register-mutation';
import {
  validateBirthDate,
  validateName,
  validatePasswordConfirmation,
  validatePhone,
  validateRegisterEmail,
  validateRegisterPassword,
} from '../service/auth-validation';
import { emptyRegisterValues, toRegisterInput, type RegisterFormValues } from '../service/register-form-mapper';

import type { LoginLocationState } from './use-login-form';

// Mesmos textos do app mobile (MOB-002)
export const EXISTING_ACCOUNT_NOTICE =
  'Não foi possível entrar com esses dados. Se você já tem conta, faça login ou recupere sua senha.';
export const REGISTERED_NOTICE = 'Cadastro recebido. Faça login para continuar.';

// Campos que o backend pode apontar no 422 (snake_case → camelCase), na ordem da tela
const SERVER_FIELDS = ['name', 'email', 'phone', 'password', 'birthDate'] as const;
const FOCUS_ORDER = ['name', 'email', 'phone', 'password', 'passwordConfirmation', 'birthDate'] as const;

type UseRegisterFormParams = {
  // "Hoje" (AAAA-MM-DD, horário local) para validar a data de nascimento; parâmetro só para os testes
  today?: () => string;
};

function localToday(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

// Cadastro (POST /users, 202) seguido de login automático, como no mobile. O 202 é sempre igual: se o login
// falhar, INVALID_CREDENTIALS indica e-mail já existente (nunca revelado) e a tela de entrar abre com um aviso.
export function useRegisterForm({ today = localToday }: UseRegisterFormParams = {}) {
  const navigate = useNavigate();
  const location = useLocation();
  // Página de origem do visitante (WC-016): vai para Entrar se o login automático falhar
  const [returnState] = useState(() => toReturnPathState(readReturnPath(location.state)));
  const { register, handleSubmit, setError, setFocus, getFieldState, formState } = useForm<RegisterFormValues>({
    defaultValues: emptyRegisterValues,
  });
  const registerMutation = useRegisterMutation();
  const login = useLoginMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const isSubmittingRef = useRef(false);

  const fields = {
    name: register('name', { validate: validateName }),
    email: register('email', { validate: validateRegisterEmail }),
    phone: register('phone', { validate: validatePhone }),
    password: register('password', { validate: validateRegisterPassword }),
    passwordConfirmation: register('passwordConfirmation', {
      validate: (value, form) => validatePasswordConfirmation(value, form.password),
    }),
    birthDate: register('birthDate', { validate: (value) => validateBirthDate(value, today()) }),
  };

  const focusFirstInvalid = () => {
    const firstInvalid = FOCUS_ORDER.find((field) => getFieldState(field).error !== undefined);
    if (firstInvalid) setFocus(firstInvalid);
  };

  const handleValidSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const input = toRegisterInput(values);
    try {
      await registerMutation.mutateAsync(input);
    } catch (error) {
      if (applyApiFieldErrors(error, setError, SERVER_FIELDS)) focusFirstInvalid();
      else setFormError(getErrorMessageWithRetry(error));
      return;
    } finally {
      // A senha não fica nas variáveis da mutation
      registerMutation.reset();
    }
    // Antes do login: a troca de status monta as rotas logadas e o AfterSignInRedirect abre "Confirmar e-mail"
    useEmailVerificationPromptStore.getState().requestPrompt();
    try {
      await login.mutateAsync({ email: input.email, password: input.password });
    } catch (error) {
      useEmailVerificationPromptStore.getState().clear();
      const notice = hasApiErrorCode(error, INVALID_CREDENTIALS) ? EXISTING_ACCOUNT_NOTICE : REGISTERED_NOTICE;
      const state: LoginLocationState = { ...returnState, email: input.email, notice };
      void navigate(paths.login, { state });
    } finally {
      login.reset();
    }
  }, focusFirstInvalid);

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
    maxBirthDate: today(),
    // Origem repassada ao link "Entrar"
    returnState,
  };
}

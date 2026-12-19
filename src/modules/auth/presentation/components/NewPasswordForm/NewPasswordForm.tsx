import type { FormEventHandler } from 'react';
import type { FieldErrors, UseFormRegisterReturn } from 'react-hook-form';

import { Button } from '@/shared/components/Button/Button';
import { PasswordField } from '@/shared/components/PasswordField/PasswordField';

import type { NewPasswordFormValues } from '../../../controllers/use-new-password-form';

import styles from './NewPasswordForm.module.css';

export const NEW_PASSWORD_LABEL = 'Nova senha';
export const NEW_PASSWORD_CONFIRMATION_LABEL = 'Confirmar nova senha';
export const SAVE_PASSWORD_LABEL = 'Salvar nova senha';

type NewPasswordFormProps = {
  fields: { newPassword: UseFormRegisterReturn; newPasswordConfirmation: UseFormRegisterReturn };
  errors: FieldErrors<NewPasswordFormValues>;
  onSubmit: FormEventHandler<HTMLFormElement>;
  isSubmitting: boolean;
  // Conta da senha nova, para o gerenciador de senhas salvar no usuário certo
  email: string;
};

export function NewPasswordForm({ fields, errors, onSubmit, isSubmitting, email }: NewPasswordFormProps) {
  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate aria-labelledby="page-title">
      {/* Só para o gerenciador de senhas: oculto (hidden), fora do Tab e da árvore de acessibilidade */}
      <input type="text" name="username" autoComplete="username" value={email} readOnly hidden />
      <PasswordField
        {...fields.newPassword}
        label={NEW_PASSWORD_LABEL}
        autoComplete="new-password"
        autoFocus
        error={errors.newPassword?.message}
      />
      <PasswordField
        {...fields.newPasswordConfirmation}
        label={NEW_PASSWORD_CONFIRMATION_LABEL}
        autoComplete="new-password"
        error={errors.newPasswordConfirmation?.message}
      />
      <Button type="submit" label={SAVE_PASSWORD_LABEL} isLoading={isSubmitting} />
    </form>
  );
}

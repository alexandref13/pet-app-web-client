import type { FormEventHandler } from 'react';
import type { FieldErrors, UseFormRegisterReturn } from 'react-hook-form';

import { Button } from '@/shared/components/Button/Button';
import { MailIcon } from '@/shared/components/Icon/icons';
import { TextField } from '@/shared/components/TextField/TextField';

import type { ForgotPasswordFormValues } from '../../../controllers/use-forgot-password-form';

import styles from './ForgotPasswordForm.module.css';

export const SEND_CODE_LABEL = 'Enviar código';

type ForgotPasswordFormProps = {
  fields: { email: UseFormRegisterReturn };
  errors: FieldErrors<ForgotPasswordFormValues>;
  onSubmit: FormEventHandler<HTMLFormElement>;
  isSubmitting: boolean;
};

export function ForgotPasswordForm({ fields, errors, onSubmit, isSubmitting }: ForgotPasswordFormProps) {
  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate aria-labelledby="page-title">
      <TextField
        {...fields.email}
        label="E-mail"
        type="email"
        icon={<MailIcon />}
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        autoFocus
        error={errors.email?.message}
      />
      <Button type="submit" label={SEND_CODE_LABEL} isLoading={isSubmitting} />
    </form>
  );
}

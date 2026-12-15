import type { FormEventHandler } from 'react';
import type { FieldErrors, UseFormRegisterReturn } from 'react-hook-form';

import { Button } from '@/shared/components/Button/Button';
import { MailIcon } from '@/shared/components/Icon/icons';
import { TextField } from '@/shared/components/TextField/TextField';

import type { LoginInput } from '../../../data/models/login-input';
import { PasswordField } from '../PasswordField/PasswordField';

import styles from './LoginForm.module.css';

type LoginFormProps = {
  fields: { email: UseFormRegisterReturn; password: UseFormRegisterReturn };
  errors: FieldErrors<LoginInput>;
  onSubmit: FormEventHandler<HTMLFormElement>;
  isSubmitting: boolean;
  // E-mail já preenchido (volta do cadastro): o foco começa na senha
  focusPassword?: boolean;
};

export function LoginForm({ fields, errors, onSubmit, isSubmitting, focusPassword = false }: LoginFormProps) {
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
        autoFocus={!focusPassword}
        error={errors.email?.message}
      />
      <PasswordField
        {...fields.password}
        label="Senha"
        autoComplete="current-password"
        autoFocus={focusPassword}
        error={errors.password?.message}
      />
      <Button type="submit" label="Entrar" isLoading={isSubmitting} />
    </form>
  );
}

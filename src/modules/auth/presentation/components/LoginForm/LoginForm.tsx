import type { FormEventHandler } from 'react';
import type { FieldErrors, UseFormRegisterReturn } from 'react-hook-form';

import { Button } from '@/shared/components/Button/Button';
import { ButtonLink, type ButtonLinkProps } from '@/shared/components/ButtonLink/ButtonLink';
import { MailIcon } from '@/shared/components/Icon/icons';
import { PasswordField } from '@/shared/components/PasswordField/PasswordField';
import { TextField } from '@/shared/components/TextField/TextField';

import type { LoginInput } from '../../../data/models/login-input';

import styles from './LoginForm.module.css';

type LoginFormProps = {
  fields: { email: UseFormRegisterReturn; password: UseFormRegisterReturn };
  errors: FieldErrors<LoginInput>;
  onSubmit: FormEventHandler<HTMLFormElement>;
  isSubmitting: boolean;
  // E-mail já preenchido (volta do cadastro): o foco começa na senha
  focusPassword?: boolean;
  // Destino de "Esqueci minha senha" (o componente não importa paths)
  forgotPasswordTo: ButtonLinkProps['to'];
};

export const FORGOT_PASSWORD_LABEL = 'Esqueci minha senha';

export function LoginForm({ fields, errors, onSubmit, isSubmitting, focusPassword = false, forgotPasswordTo }: LoginFormProps) {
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
      <div className={styles.forgot}>
        <ButtonLink to={forgotPasswordTo} label={FORGOT_PASSWORD_LABEL} variant="quiet" />
      </div>
      <Button type="submit" label="Entrar" isLoading={isSubmitting} />
    </form>
  );
}

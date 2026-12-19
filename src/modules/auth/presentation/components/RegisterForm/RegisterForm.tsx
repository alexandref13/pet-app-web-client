import type { FormEventHandler } from 'react';
import type { FieldErrors, UseFormRegisterReturn } from 'react-hook-form';

import { Button } from '@/shared/components/Button/Button';
import { MailIcon } from '@/shared/components/Icon/icons';
import { PasswordField } from '@/shared/components/PasswordField/PasswordField';
import { PhoneField } from '@/shared/components/PhoneField/PhoneField';
import { TextField } from '@/shared/components/TextField/TextField';

import type { RegisterFormValues } from '../../../service/register-form-mapper';

import styles from './RegisterForm.module.css';

type RegisterFormProps = {
  fields: Record<keyof RegisterFormValues, UseFormRegisterReturn>;
  errors: FieldErrors<RegisterFormValues>;
  onSubmit: FormEventHandler<HTMLFormElement>;
  isSubmitting: boolean;
  // AAAA-MM-DD de hoje: o calendário não oferece datas futuras
  maxBirthDate: string;
};

export function RegisterForm({ fields, errors, onSubmit, isSubmitting, maxBirthDate }: RegisterFormProps) {
  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate aria-labelledby="page-title">
      <TextField {...fields.name} label="Nome" autoComplete="name" autoFocus error={errors.name?.message} />
      <TextField
        {...fields.email}
        label="E-mail"
        type="email"
        icon={<MailIcon />}
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        error={errors.email?.message}
      />
      <PhoneField {...fields.phone} label="Celular" hint="Com DDD." error={errors.phone?.message} />
      <PasswordField
        {...fields.password}
        label="Senha"
        autoComplete="new-password"
        hint="De 6 a 128 caracteres."
        error={errors.password?.message}
      />
      <PasswordField
        {...fields.passwordConfirmation}
        label="Confirmar senha"
        autoComplete="new-password"
        error={errors.passwordConfirmation?.message}
      />
      <TextField
        {...fields.birthDate}
        label="Data de nascimento (opcional)"
        type="date"
        max={maxBirthDate}
        error={errors.birthDate?.message}
      />
      <Button type="submit" label="Criar conta" isLoading={isSubmitting} />
    </form>
  );
}

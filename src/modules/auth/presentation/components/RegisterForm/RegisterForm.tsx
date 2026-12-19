import type { FormEventHandler } from 'react';
import type { FieldErrors } from 'react-hook-form';

import { AddressFields } from '@/shared/components/AddressFields/AddressFields';
import { Button } from '@/shared/components/Button/Button';
import { CheckboxField } from '@/shared/components/CheckboxField/CheckboxField';
import { MailIcon } from '@/shared/components/Icon/icons';
import { PasswordField } from '@/shared/components/PasswordField/PasswordField';
import { PhoneField } from '@/shared/components/PhoneField/PhoneField';
import { TextField } from '@/shared/components/TextField/TextField';

import type { RegisterFormFields, RegisterFormValues } from '../../../service/register-form-mapper';
import { ADD_ADDRESS_HINT, ADD_ADDRESS_LABEL } from '../../../service/register-texts';

import styles from './RegisterForm.module.css';

type RegisterFormProps = {
  fields: RegisterFormFields;
  errors: FieldErrors<RegisterFormValues>;
  onSubmit: FormEventHandler<HTMLFormElement>;
  isSubmitting: boolean;
  // AAAA-MM-DD de hoje: o calendário não oferece datas futuras
  maxBirthDate: string;
  // "Adicionar endereço" ligado: os campos aparecem logo depois dele
  hasAddress: boolean;
};

// Endereço opcional (WC-011, MOB-016): a caixa fica com o foco ao ligar e os campos vêm em seguida na ordem do DOM
// (o próximo Tab entra no grupo "Endereço"); desligar remove os campos e o envio leva address: null.
export function RegisterForm({ fields, errors, onSubmit, isSubmitting, maxBirthDate, hasAddress }: RegisterFormProps) {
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
      <CheckboxField {...fields.hasAddress} label={ADD_ADDRESS_LABEL} hint={ADD_ADDRESS_HINT} />
      {hasAddress ? (
        <fieldset className={styles.address}>
          <legend className="visually-hidden">Endereço</legend>
          <AddressFields fields={fields.address} errors={errors.address} />
        </fieldset>
      ) : null}
      <Button type="submit" label="Criar conta" isLoading={isSubmitting} />
    </form>
  );
}

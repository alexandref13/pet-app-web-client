import { Button } from '@/shared/components/Button/Button';
import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { FormAlert } from '@/shared/components/FormAlert/FormAlert';
import { PasswordField } from '@/shared/components/PasswordField/PasswordField';

import type { ChangePasswordFormController } from '../../../controllers/use-change-password-form';

import styles from '../form.module.css';

type ChangePasswordFormProps = ChangePasswordFormController & {
  // E-mail da conta num campo "username" escondido: o gerenciador de senhas sabe de qual conta é a senha nova
  email: string;
  cancelTo: string;
};

export function ChangePasswordForm({ fields, errors, submit, isSubmitting, formError, email, cancelTo }: ChangePasswordFormProps) {
  return (
    <form className={styles.form} onSubmit={submit} noValidate aria-labelledby="page-title">
      {formError ? <FormAlert message={formError} tone="error" /> : null}
      <input type="text" name="username" autoComplete="username" value={email} readOnly hidden />
      <PasswordField
        {...fields.currentPassword}
        label="Senha atual"
        autoComplete="current-password"
        aria-required="true"
        error={errors.currentPassword?.message}
      />
      <PasswordField
        {...fields.newPassword}
        label="Nova senha"
        autoComplete="new-password"
        hint="De 6 a 128 caracteres."
        aria-required="true"
        error={errors.newPassword?.message}
      />
      <PasswordField
        {...fields.newPasswordConfirmation}
        label="Confirmar nova senha"
        autoComplete="new-password"
        aria-required="true"
        error={errors.newPasswordConfirmation?.message}
      />
      <div className={styles.actions}>
        <Button type="submit" label="Alterar senha" isLoading={isSubmitting} />
        <ButtonLink to={cancelTo} label="Cancelar" variant="secondary" />
      </div>
    </form>
  );
}

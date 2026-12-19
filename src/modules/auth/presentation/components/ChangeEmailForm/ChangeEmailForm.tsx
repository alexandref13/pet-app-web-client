import { Button } from '@/shared/components/Button/Button';
import { FormAlert } from '@/shared/components/FormAlert/FormAlert';
import { MailIcon } from '@/shared/components/Icon/icons';
import { PasswordField } from '@/shared/components/PasswordField/PasswordField';
import { TextField } from '@/shared/components/TextField/TextField';

import type { ChangeEmailFormController } from '../../../controllers/use-change-email-form';
import { EMAIL_MAX } from '../../../service/auth-validation';

import styles from './ChangeEmailForm.module.css';

export const NEW_EMAIL_LABEL = 'Novo e-mail';
export const CURRENT_PASSWORD_LABEL = 'Senha atual';
export const SEND_CODE_LABEL = 'Enviar código';
export const NEW_EMAIL_HINT = 'Enviaremos um código para o novo e-mail. O atual continua valendo até você confirmar.';

type ChangeEmailFormProps = Pick<
  ChangeEmailFormController,
  'fields' | 'errors' | 'submit' | 'isSubmitting' | 'formError' | 'currentEmail' | 'focusNewEmail'
>;

// Passo 1 da troca de e-mail: novo endereço + senha atual. Mobile-first: uma coluna, botão na largura toda < 768
export function ChangeEmailForm({ fields, errors, submit, isSubmitting, formError, currentEmail, focusNewEmail }: ChangeEmailFormProps) {
  return (
    <form className={styles.form} onSubmit={submit} noValidate aria-labelledby="page-title">
      {formError ? <FormAlert message={formError} tone="error" /> : null}
      <p className={styles.current}>
        E-mail atual: <strong>{currentEmail}</strong>
      </p>
      <TextField
        {...fields.newEmail}
        label={NEW_EMAIL_LABEL}
        type="email"
        icon={<MailIcon />}
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={EMAIL_MAX}
        hint={NEW_EMAIL_HINT}
        aria-required="true"
        autoFocus={focusNewEmail}
        error={errors.newEmail?.message}
      />
      <PasswordField
        {...fields.currentPassword}
        label={CURRENT_PASSWORD_LABEL}
        autoComplete="current-password"
        aria-required="true"
        error={errors.currentPassword?.message}
      />
      <div className={styles.actions}>
        <Button type="submit" label={SEND_CODE_LABEL} isLoading={isSubmitting} />
      </div>
    </form>
  );
}

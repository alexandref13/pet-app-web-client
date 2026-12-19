import { Navigate } from 'react-router';

import { paths } from '@/navigation/paths';
import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { FormAlert } from '@/shared/components/FormAlert/FormAlert';
import { Page } from '@/shared/components/Page/Page';

import { useChangeEmailCodeForm } from '../../../controllers/use-change-email-code-form';
import { CodeForm } from '../../components/CodeForm/CodeForm';

import styles from './ChangeEmailCodePage.module.css';

export const CHANGE_EMAIL_CODE_TITLE = 'Confirme o novo e-mail';
export const USE_OTHER_EMAIL_LABEL = 'Usar outro e-mail';

// Alterar e-mail, passo 2: código de 6 dígitos enviado ao novo endereço (mesma composição de Confirmar e-mail)
export function ChangeEmailCodePage() {
  const { newEmail, hasEmail, otherEmailState, notice, formError, submit, resend, ...form } = useChangeEmailCodeForm();

  // URL direta, sem o novo e-mail do passo 1: nenhuma requisição, volta ao passo 1
  if (!hasEmail) return <Navigate to={paths.accountEmail} replace />;

  return (
    <Page title={CHANGE_EMAIL_CODE_TITLE}>
      <div className={styles.content}>
        <p className={styles.lead}>
          Enviamos um código de 6 dígitos para <strong>{newEmail}</strong>.
        </p>
        {notice ? <FormAlert tone="info" message={notice} /> : null}
        {formError ? <FormAlert tone="error" message={formError} /> : null}
        <CodeForm {...form} onSubmit={submit} onResend={resend} submitLabel="Confirmar" />
        <ButtonLink to={paths.accountEmail} replace state={otherEmailState} label={USE_OTHER_EMAIL_LABEL} variant="quiet" />
      </div>
    </Page>
  );
}

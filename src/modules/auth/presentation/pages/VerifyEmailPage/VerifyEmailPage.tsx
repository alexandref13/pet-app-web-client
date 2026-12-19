import { Button } from '@/shared/components/Button/Button';
import { ErrorState } from '@/shared/components/ErrorState/ErrorState';
import { FormAlert } from '@/shared/components/FormAlert/FormAlert';
import { Loading } from '@/shared/components/Loading/Loading';
import { Page } from '@/shared/components/Page/Page';

import { EMAIL_CONFIRMED_MESSAGE, useVerifyEmailForm } from '../../../controllers/use-verify-email-form';
import { CodeForm } from '../../components/CodeForm/CodeForm';

import styles from './VerifyEmailPage.module.css';

// Depois de confirmar: segue para a página de origem do cadastro (ou o Início)
export const VERIFY_EMAIL_CONTINUE_LABEL = 'Continuar';

// Área logada (dentro do layout do site): aberta logo após o cadastro ou pelo atalho do Início
export function VerifyEmailPage() {
  const { email, isLoading, isLoadError, loadErrorMessage, retry, isConfirmed, leave, formError, notice, submit, resend, ...form } =
    useVerifyEmailForm();

  return (
    <Page title="Confirmar e-mail">
      <div className={styles.content}>
        {isLoading ? <Loading /> : null}
        {isLoadError ? <ErrorState message={loadErrorMessage} onRetry={retry} /> : null}
        {!isLoading && !isLoadError && isConfirmed ? (
          <>
            <FormAlert tone="info" message={EMAIL_CONFIRMED_MESSAGE} />
            <Button label={VERIFY_EMAIL_CONTINUE_LABEL} onClick={leave} />
          </>
        ) : null}
        {!isLoading && !isLoadError && !isConfirmed ? (
          <>
            <p className={styles.lead}>
              Enviamos um código de 6 dígitos para <strong>{email}</strong>.
            </p>
            {notice ? <FormAlert tone="info" message={notice} /> : null}
            {formError ? <FormAlert tone="error" message={formError} /> : null}
            <CodeForm {...form} onSubmit={submit} onResend={resend} submitLabel="Confirmar" />
            <Button label="Agora não" variant="quiet" onClick={leave} />
          </>
        ) : null}
      </div>
    </Page>
  );
}

import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { ErrorState } from '@/shared/components/ErrorState/ErrorState';
import { FormAlert } from '@/shared/components/FormAlert/FormAlert';
import { Loading } from '@/shared/components/Loading/Loading';
import { Page } from '@/shared/components/Page/Page';
import { paths } from '@/navigation/paths';

import { useHome } from '../../../controllers/use-home';

import styles from './HomePage.module.css';

export const EMAIL_NOT_VERIFIED_NOTICE = 'Confirme seu e-mail para poder agendar.';

export function HomePage() {
  const home = useHome();

  return (
    <Page title="Início">
      {home.isLoading ? <Loading /> : null}
      {home.isError ? <ErrorState message={home.errorMessage} onRetry={home.retry} /> : null}
      {home.greetingName ? <p className={styles.greeting}>Olá, {home.greetingName}!</p> : null}
      {home.isEmailVerified ? null : (
        <div className={styles.notice}>
          <FormAlert tone="info" message={EMAIL_NOT_VERIFIED_NOTICE} />
          <ButtonLink to={paths.verifyEmail} label="Confirmar e-mail" variant="secondary" />
        </div>
      )}
    </Page>
  );
}

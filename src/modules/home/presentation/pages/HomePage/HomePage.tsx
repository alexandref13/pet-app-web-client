import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { ErrorState } from '@/shared/components/ErrorState/ErrorState';
import { FormAlert } from '@/shared/components/FormAlert/FormAlert';
import { Loading } from '@/shared/components/Loading/Loading';
import { Page } from '@/shared/components/Page/Page';
import { paths } from '@/navigation/paths';

import { useHome } from '../../../controllers/use-home';

import styles from './HomePage.module.css';

export const EMAIL_NOT_VERIFIED_NOTICE = 'Confirme seu e-mail para poder agendar.';
export const HOME_HEADLINE = 'Banho e tosa perto de você, sem fila';

// Início (design v1 · 02 Início, só o que existe hoje): faixa com saudação, chamada e o aviso de e-mail. O h1
// "Início" continua o primeiro título, só para leitor de tela; a chamada é um <p> com estilo de destaque.
export function HomePage() {
  const home = useHome();

  return (
    <Page
      title="Início"
      titleVisuallyHidden
      hero={
        <div className={styles.hero}>
          {home.greetingName ? <p className={styles.greeting}>Olá, {home.greetingName}!</p> : null}
          <p className={styles.headline}>{HOME_HEADLINE}</p>
          {home.isEmailVerified ? null : (
            <div className={styles.notice}>
              <FormAlert tone="info" message={EMAIL_NOT_VERIFIED_NOTICE} />
              <ButtonLink to={paths.verifyEmail} label="Confirmar e-mail" variant="secondary" />
            </div>
          )}
        </div>
      }
    >
      {home.isLoading ? <Loading /> : null}
      {home.isError ? <ErrorState message={home.errorMessage} onRetry={home.retry} /> : null}
    </Page>
  );
}

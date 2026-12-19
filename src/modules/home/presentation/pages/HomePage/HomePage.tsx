import { useLocation } from 'react-router';

import { paths } from '@/navigation/paths';
import { toReturnPath, type ReturnPathState } from '@/navigation/return-path';
import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { ErrorState } from '@/shared/components/ErrorState/ErrorState';
import { FormAlert } from '@/shared/components/FormAlert/FormAlert';
import { Loading } from '@/shared/components/Loading/Loading';
import { LoginPrompt } from '@/shared/components/LoginPrompt/LoginPrompt';
import { Page } from '@/shared/components/Page/Page';

import { useHome } from '../../../controllers/use-home';

import styles from './HomePage.module.css';

export const EMAIL_NOT_VERIFIED_NOTICE = 'Confirme seu e-mail para poder agendar.';
export const HOME_HEADLINE = 'Banho e tosa perto de você, sem fila';

// Início (design v1 · 02 Início, só o que existe hoje): faixa com saudação, chamada e o aviso de e-mail. O h1
// "Início" continua o primeiro título, só para leitor de tela; a chamada é um <p> com estilo de destaque.
// Visitante (WC-016): sem saudação nem aviso de e-mail; aviso de sessão expirada (uma vez) e o convite compacto.
export function HomePage() {
  const home = useHome();
  const location = useLocation();
  const returnState: ReturnPathState = { from: toReturnPath(location) };

  return (
    <Page
      title="Início"
      titleVisuallyHidden
      hero={
        <div className={styles.hero}>
          {home.greetingName ? <p className={styles.greeting}>Olá, {home.greetingName}!</p> : null}
          <p className={styles.headline}>{HOME_HEADLINE}</p>
          {home.sessionEndNotice ? <FormAlert tone="info" message={home.sessionEndNotice} /> : null}
          {home.isEmailVerified ? null : (
            <div className={styles.notice}>
              <FormAlert tone="info" message={EMAIL_NOT_VERIFIED_NOTICE} />
              <ButtonLink to={paths.verifyEmail} label="Confirmar e-mail" variant="secondary" />
            </div>
          )}
        </div>
      }
    >
      {home.isGuest ? (
        <LoginPrompt
          reason="home"
          compact
          loginLink={{ to: paths.login, state: returnState }}
          registerLink={{ to: paths.register, state: returnState }}
        />
      ) : null}
      {home.isLoading ? <Loading /> : null}
      {home.isError ? <ErrorState message={home.errorMessage} onRetry={home.retry} /> : null}
    </Page>
  );
}

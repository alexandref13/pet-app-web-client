import { Suspense, type MouseEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { ExploreSearchForm } from '@/navigation/ExploreSearchForm/ExploreSearchForm';
import { LoginPromptDialog } from '@/navigation/LoginPromptDialog';
import { lazyPage } from '@/navigation/lazy-page';
import { paths, storeProfilePath } from '@/navigation/paths';
import { toReturnPath, type ReturnPathState } from '@/navigation/return-path';
import { useAccountGate } from '@/navigation/use-account-gate';
import { Avatar } from '@/shared/components/Avatar/Avatar';
import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { ErrorState } from '@/shared/components/ErrorState/ErrorState';
import { FormAlert } from '@/shared/components/FormAlert/FormAlert';
import { LoginPrompt } from '@/shared/components/LoginPrompt/LoginPrompt';
import { Page } from '@/shared/components/Page/Page';
import { isPlainLeftClick } from '@/shared/helpers/is-plain-left-click';

import { useHome } from '../../../controllers/use-home';
import { useStoreShowcase } from '../../../controllers/use-store-showcase';
import {
  CONFIRM_EMAIL_LABEL,
  EMAIL_NOT_VERIFIED_NOTICE,
  HOME_HEADLINE,
  HOME_TITLE,
  LOADING_NEXT_APPOINTMENT_LABEL,
  LOADING_PETS_LABEL,
  NEXT_APPOINTMENT_TITLE,
  PETS_TITLE,
} from '../../../service/home-copy';
import { HOME_SHORTCUTS, type HomeShortcut } from '../../../service/home-shortcuts';
import { HomeShortcuts } from '../../components/HomeShortcuts/HomeShortcuts';
import { SectionLoading } from '../../components/SectionLoading/SectionLoading';
import { StoreShowcase } from '../../components/StoreShowcase/StoreShowcase';

import styles from './HomePage.module.css';

// Chunk das seções da conta: baixado só quando o Início abre com sessão
const AccountSections = lazyPage(() => import('../../../home-account-sections'), 'AccountSections');

// Enquanto o chunk chega: os mesmos títulos com "Carregando…" (a faixa, os atalhos e a vitrine não esperam)
function AccountSectionsFallback() {
  return (
    <>
      <SectionLoading title={NEXT_APPOINTMENT_TITLE} loadingLabel={LOADING_NEXT_APPOINTMENT_LABEL} />
      <SectionLoading title={PETS_TITLE} loadingLabel={LOADING_PETS_LABEL} />
    </>
  );
}

// Início (design v1 · 02, MOB-007/033/034). Cada bloco lê a query de quem já é dono dela (Agenda, Pets, Explorar,
// /me), então o Início não faz requisição própria; cada seção carrega, falha e tenta de novo sozinha.
// O h1 "Início" continua o primeiro título, só para leitor de tela; a chamada é um <p> com estilo de destaque.
// Visitante (WC-016): "Olá!", aviso de sessão expirada (uma vez), convite compacto, atalhos e vitrine.
export function HomePage() {
  const home = useHome();
  const showcase = useStoreShowcase();
  const { requireAccount, dialogProps } = useAccountGate();
  const navigate = useNavigate();
  const location = useLocation();
  const returnState: ReturnPathState = { from: toReturnPath(location) };

  // Atalho de conta (Meus pets, Cadastrar pet, Agenda): o visitante recebe o convite e a URL fica; com sessão navega.
  // Ctrl/⌘/Shift/Alt/meio seguem o href (nova aba). Explorar é sempre um link comum.
  const onShortcutClick = (event: MouseEvent<HTMLAnchorElement>, shortcut: HomeShortcut): void => {
    const reason = shortcut.guestReason;
    if (reason === null || event.defaultPrevented || !isPlainLeftClick(event)) return;
    event.preventDefault();
    // Safari não foca o link no clique: o convite devolve o foco a quem o abriu
    event.currentTarget.focus();
    requireAccount(reason, () => void navigate(shortcut.to));
  };

  return (
    <Page
      title={HOME_TITLE}
      titleVisuallyHidden
      hero={
        <div className={styles.hero}>
          <div className={styles.greetingRow}>
            {home.avatar ? <Avatar photoUrl={home.avatar.photoUrl} initials={home.avatar.initials} /> : null}
            <p className={styles.greeting}>{home.greeting}</p>
          </div>
          <p className={styles.headline}>{HOME_HEADLINE}</p>
          {home.sessionEndNotice ? <FormAlert tone="info" message={home.sessionEndNotice} /> : null}
          {home.isEmailVerified ? null : (
            <div className={styles.notice}>
              <FormAlert tone="info" message={EMAIL_NOT_VERIFIED_NOTICE} />
              <ButtonLink to={paths.verifyEmail} label={CONFIRM_EMAIL_LABEL} variant="secondary" />
            </div>
          )}
          {home.isError ? <ErrorState message={home.errorMessage} onRetry={home.retry} /> : null}
          <ExploreSearchForm variant="hero" />
        </div>
      }
    >
      <div className={styles.body}>
        {home.isGuest ? (
          <LoginPrompt
            reason="home"
            compact
            loginLink={{ to: paths.login, state: returnState }}
            registerLink={{ to: paths.register, state: returnState }}
          />
        ) : (
          <div className={styles.cards}>
            <Suspense fallback={<AccountSectionsFallback />}>
              <AccountSections />
            </Suspense>
          </div>
        )}
        <HomeShortcuts shortcuts={HOME_SHORTCUTS} onShortcutClick={onShortcutClick} />
        <StoreShowcase state={showcase} seeAllTo={paths.explore} getStoreTo={storeProfilePath} />
      </div>
      <LoginPromptDialog {...dialogProps} />
    </Page>
  );
}

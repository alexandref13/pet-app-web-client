import { Suspense } from 'react';
import { Link, Outlet, useMatch } from 'react-router';

import { paths } from '@/navigation/paths';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog/ConfirmDialog';
import { EditIcon, LockIcon, MailIcon, MapPinIcon, UserIcon } from '@/shared/components/Icon/icons';
import { Loading } from '@/shared/components/Loading/Loading';
import { SIGN_OUT_DESCRIPTION, SIGN_OUT_LABEL, SIGN_OUT_TITLE } from '@/shared/helpers/sign-out-copy';

import { useAccountSummary } from '../../../controllers/use-account';
import { useAccountSignOut } from '../../../controllers/use-account-sign-out';
import {
  ACCOUNT_MENU_LABEL,
  ACCOUNT_SUMMARY_LABEL,
  ADDRESSES_TITLE,
  BACK_TO_ACCOUNT_LABEL,
  CHANGE_EMAIL_LABEL,
  CHANGE_PASSWORD_TITLE,
  EDIT_PROFILE_TITLE,
} from '../../../service/account-texts';
import { AccountMenu, type AccountMenuLink } from '../../components/AccountMenu/AccountMenu';
import { AccountProfileCard } from '../../components/AccountProfileCard/AccountProfileCard';

import styles from './AccountLayout.module.css';

// O que as páginas da conta recebem do layout (useOutletContext): o "Sair" da lista do celular abre o mesmo diálogo
export type AccountLayoutContext = { requestSignOut: () => void; isSigningOut: boolean };

const MENU_LINKS: readonly AccountMenuLink[] = [
  { label: ACCOUNT_SUMMARY_LABEL, to: paths.account, icon: UserIcon, end: true },
  { label: EDIT_PROFILE_TITLE, to: paths.accountProfile, icon: EditIcon },
  { label: ADDRESSES_TITLE, to: paths.accountAddresses, icon: MapPinIcon },
  // Sem `end`: fica ativo também no passo do código (/conta/email/codigo)
  { label: CHANGE_EMAIL_LABEL, to: paths.accountEmail, icon: MailIcon },
  { label: CHANGE_PASSWORD_TITLE, to: paths.accountPassword, icon: LockIcon },
];

// Casca das páginas /conta* (design v1 frame 13), mobile-first: abaixo de 1024 só a página (com "Voltar para Conta"
// nas sub-páginas); a partir de 1024 duas colunas, com o cartão do perfil e o menu "Conta" à esquerda.
export function AccountLayout() {
  const summary = useAccountSummary();
  const signOut = useAccountSignOut();
  const isSummaryPage = useMatch({ path: paths.account, end: true }) !== null;
  const context: AccountLayoutContext = { requestSignOut: signOut.requestSignOut, isSigningOut: signOut.isSigningOut };

  return (
    <div className={styles.layout}>
      <div className={styles.aside}>
        {summary ? <AccountProfileCard summary={summary} /> : null}
        <AccountMenu
          label={ACCOUNT_MENU_LABEL}
          links={MENU_LINKS}
          onSignOut={signOut.requestSignOut}
          isSigningOut={signOut.isSigningOut}
        />
      </div>
      <div className={styles.content}>
        {isSummaryPage ? null : (
          <div className={styles.back}>
            <Link to={paths.account} className={styles.backLink}>
              {BACK_TO_ACCOUNT_LABEL}
            </Link>
          </div>
        )}
        {/* As páginas vêm no mesmo chunk; o Suspense daqui mantém o menu na tela enquanto uma delas resolve */}
        <Suspense fallback={<Loading />}>
          <Outlet context={context} />
        </Suspense>
      </div>
      <ConfirmDialog
        isOpen={signOut.isConfirmOpen}
        title={SIGN_OUT_TITLE}
        description={SIGN_OUT_DESCRIPTION}
        confirmLabel={SIGN_OUT_LABEL}
        isConfirming={signOut.isSigningOut}
        onCancel={signOut.cancel}
        onConfirm={signOut.confirm}
        focusAfterCloseRef={signOut.focusAfterCloseRef}
      />
    </div>
  );
}

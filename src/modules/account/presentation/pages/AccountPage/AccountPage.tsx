import type { ComponentType } from 'react';
import { Link, useOutletContext } from 'react-router';

import { paths } from '@/navigation/paths';
import { useRouteNotice } from '@/navigation/use-route-notice';
import { Avatar } from '@/shared/components/Avatar/Avatar';
import { Button } from '@/shared/components/Button/Button';
import { ErrorState } from '@/shared/components/ErrorState/ErrorState';
import { ChevronRightIcon, EditIcon, LockIcon, LogOutIcon, MailIcon, MapPinIcon } from '@/shared/components/Icon/icons';
import { Loading } from '@/shared/components/Loading/Loading';
import { Page } from '@/shared/components/Page/Page';
import { StatusBadge } from '@/shared/components/StatusBadge/StatusBadge';
import { SIGN_OUT_LABEL } from '@/shared/helpers/sign-out-copy';

import { useAccount } from '../../../controllers/use-account';
import {
  ACCOUNT_TITLE,
  ADDRESSES_TITLE,
  CHANGE_EMAIL_LABEL,
  CHANGE_PASSWORD_TITLE,
  EDIT_PROFILE_TITLE,
  EMAIL_NOT_VERIFIED_LABEL,
  EMAIL_VERIFIED_LABEL,
  LOADING_ACCOUNT_LABEL,
  VERIFY_EMAIL_LABEL,
} from '../../../service/account-texts';
import type { AccountLayoutContext } from '../AccountLayout/AccountLayout';

import styles from './AccountPage.module.css';

type ActionLink = { label: string; to: string; icon: ComponentType };

// Lista do celular (< 1024; a partir daí o menu lateral tem os mesmos itens, na mesma ordem)
const ACTION_LINKS: readonly ActionLink[] = [
  { label: EDIT_PROFILE_TITLE, to: paths.accountProfile, icon: EditIcon },
  { label: ADDRESSES_TITLE, to: paths.accountAddresses, icon: MapPinIcon },
  { label: CHANGE_EMAIL_LABEL, to: paths.accountEmail, icon: MailIcon },
  { label: CHANGE_PASSWORD_TITLE, to: paths.accountPassword, icon: LockIcon },
];

export function AccountPage() {
  const notice = useRouteNotice();
  const account = useAccount();
  const { requestSignOut, isSigningOut } = useOutletContext<AccountLayoutContext>();
  const view = account.view;

  let content;
  if (account.isError) {
    content = <ErrorState message={account.errorMessage} onRetry={account.retry} />;
  } else if (!view) {
    content = <Loading label={LOADING_ACCOUNT_LABEL} />;
  } else {
    const rows = [
      { label: 'Celular', value: view.phone },
      { label: 'Data de nascimento', value: view.birthDate },
      { label: 'Endereço padrão', value: view.defaultAddress },
      { label: 'Pets', value: view.petCount },
    ];
    content = (
      <>
        <div className={styles.summary}>
          <span className={styles.avatar}>
            <Avatar photoUrl={view.photoUrl} initials={view.initials} size="lg" />
          </span>
          <div className={styles.identity}>
            <h2 className={styles.name}>{view.name}</h2>
            <p className={styles.email}>{view.email}</p>
            <p className={styles.verification}>
              <StatusBadge
                tone={view.isEmailVerified ? 'success' : 'warning'}
                label={view.isEmailVerified ? EMAIL_VERIFIED_LABEL : EMAIL_NOT_VERIFIED_LABEL}
              />
              {/* Sem estado: Confirmar e-mail não reenvia o código sozinho */}
              {view.isEmailVerified ? null : (
                <Link to={paths.verifyEmail} className={styles.verifyLink}>
                  {VERIFY_EMAIL_LABEL}
                </Link>
              )}
            </p>
          </div>
        </div>
        <dl className={styles.details}>
          {rows.map((row) => (
            <div key={row.label} className={styles.detail}>
              <dt className={styles.detailLabel}>{row.label}</dt>
              <dd className={styles.detailValue}>{row.value}</dd>
            </div>
          ))}
        </dl>
        <div className={styles.phoneOnly}>
          <ul className={styles.actions}>
            {ACTION_LINKS.map(({ label, to, icon: Icon }) => (
              <li key={to}>
                <Link to={to} className={styles.action}>
                  <span className={styles.actionIcon} aria-hidden="true">
                    <Icon />
                  </span>
                  <span className={styles.actionLabel}>{label}</span>
                  <span className={styles.chevron} aria-hidden="true">
                    <ChevronRightIcon />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <div className={styles.signOut}>
            <Button
              label={SIGN_OUT_LABEL}
              variant="danger"
              icon={<LogOutIcon />}
              aria-haspopup="dialog"
              isLoading={isSigningOut}
              onClick={requestSignOut}
            />
          </div>
        </div>
      </>
    );
  }

  return (
    <Page title={ACCOUNT_TITLE}>
      <p role="status" className={styles.notice}>
        {notice}
      </p>
      {content}
    </Page>
  );
}

import { Avatar } from '@/shared/components/Avatar/Avatar';

import type { AccountSummaryView } from '../../../service/account-formatters';

import styles from './AccountProfileCard.module.css';

type AccountProfileCardProps = { summary: AccountSummaryView };

// Cartão do menu lateral (design v1 frame 13): avatar, nome e "Cliente desde". Sem título: o h1 da página vem depois.
export function AccountProfileCard({ summary }: AccountProfileCardProps) {
  return (
    <div className={styles.card}>
      <Avatar photoUrl={summary.photoUrl} initials={summary.initials} size="lg" />
      <p className={styles.name}>{summary.name}</p>
      {summary.memberSince ? <p className={styles.since}>{summary.memberSince}</p> : null}
    </div>
  );
}

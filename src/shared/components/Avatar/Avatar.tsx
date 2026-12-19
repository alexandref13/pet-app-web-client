import { useState } from 'react';

import { AVATAR_LG_SIZE_PX, PET_AVATAR_SIZE_PX } from '@/shared/theme/image-sizes';

import styles from './Avatar.module.css';

// md = cartões e ficha do pet (64 px); lg = conta (72 px, design v1 .av-lg)
export type AvatarSize = 'md' | 'lg';

type AvatarProps = {
  photoUrl: string | null;
  initials: string;
  size?: AvatarSize;
};

const SIZE_PX: Record<AvatarSize, number> = { md: PET_AVATAR_SIZE_PX, lg: AVATAR_LG_SIZE_PX };

type PhotoProps = { url: string; initials: string; size: AvatarSize };

// key={url} no pai: uma foto nova começa sem a marca de "falhou"
function Photo({ url, initials, size }: PhotoProps) {
  const [failed, setFailed] = useState(false);
  if (failed) return <Initials initials={initials} size={size} />;
  return (
    <img
      className={`${styles.avatar} ${styles[size]}`}
      src={url}
      alt=""
      width={SIZE_PX[size]}
      height={SIZE_PX[size]}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}

function Initials({ initials, size }: { initials: string; size: AvatarSize }) {
  return (
    <span className={`${styles.avatar} ${styles[size]} ${styles.initials}`} aria-hidden="true">
      {initials}
    </span>
  );
}

// Foto (decorativa: o nome está ao lado) ou as iniciais num círculo tingido, sem foto ou se a imagem falhar.
// Pets (WC-008) e conta (WC-009)
export function Avatar({ photoUrl, initials, size = 'md' }: AvatarProps) {
  return photoUrl ? (
    <Photo key={photoUrl} url={photoUrl} initials={initials} size={size} />
  ) : (
    <Initials initials={initials} size={size} />
  );
}

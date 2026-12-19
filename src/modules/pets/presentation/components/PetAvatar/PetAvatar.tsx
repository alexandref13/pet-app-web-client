import { useState } from 'react';

import { PET_AVATAR_SIZE_PX } from '@/shared/theme/image-sizes';

import styles from './PetAvatar.module.css';

type PetAvatarProps = {
  photoUrl: string | null;
  initials: string;
};

type PhotoProps = { url: string; initials: string };

// key={url} no pai: uma foto nova começa sem a marca de "falhou"
function Photo({ url, initials }: PhotoProps) {
  const [failed, setFailed] = useState(false);
  if (failed) return <Initials initials={initials} />;
  return (
    <img
      className={styles.avatar}
      src={url}
      alt=""
      width={PET_AVATAR_SIZE_PX}
      height={PET_AVATAR_SIZE_PX}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}

function Initials({ initials }: { initials: string }) {
  return (
    <span className={`${styles.avatar} ${styles.initials}`} aria-hidden="true">
      {initials}
    </span>
  );
}

// Foto do pet (decorativa: o nome está ao lado) ou as iniciais num círculo tingido, sem foto ou se a imagem falhar
export function PetAvatar({ photoUrl, initials }: PetAvatarProps) {
  return photoUrl ? <Photo key={photoUrl} url={photoUrl} initials={initials} /> : <Initials initials={initials} />;
}

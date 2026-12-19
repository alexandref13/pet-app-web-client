import { useState } from 'react';

import { StoreIcon } from '@/shared/components/Icon/icons';
import { STORE_PROFILE_COVER_HEIGHT_PX, STORE_PROFILE_COVER_WIDTH_PX } from '@/shared/theme/image-sizes';

import styles from './StoreCover.module.css';

type StoreCoverProps = {
  // Foto da loja; null (ou falha ao carregar) mostra o ícone de loja
  url: string | null;
};

// Capa decorativa do perfil da loja (o nome está no h1). Use key={url}: uma foto nova começa sem a marca de "falhou".
export function StoreCover({ url }: StoreCoverProps) {
  const [failed, setFailed] = useState(false);
  if (!url || failed) {
    return (
      <span className={`${styles.cover} ${styles.placeholder}`} aria-hidden="true" data-testid="store-cover-placeholder">
        <StoreIcon />
      </span>
    );
  }
  return (
    <img
      className={styles.cover}
      src={url}
      alt=""
      width={STORE_PROFILE_COVER_WIDTH_PX}
      height={STORE_PROFILE_COVER_HEIGHT_PX}
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}

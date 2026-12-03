import { useState } from 'react';

import { THUMBNAIL_SIZE_PX } from '@/shared/theme/image-sizes';

import styles from './Thumbnail.module.css';

type ThumbnailProps = {
  url: string | null;
};

// Imagem decorativa (o nome do item está na célula ao lado). Sem URL ou com falha: caixa neutra.
// Use key={url}: uma URL nova começa sem a marca de "falhou".
export function Thumbnail({ url }: ThumbnailProps) {
  const [failed, setFailed] = useState(false);
  if (!url || failed) return <span className={styles.placeholder} aria-hidden="true" data-testid="thumbnail-placeholder" />;
  return (
    <img
      className={styles.image}
      src={url}
      alt=""
      width={THUMBNAIL_SIZE_PX}
      height={THUMBNAIL_SIZE_PX}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}

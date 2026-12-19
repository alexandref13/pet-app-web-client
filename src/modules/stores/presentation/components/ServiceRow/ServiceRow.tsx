import type { MouseEvent } from 'react';

import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { Thumbnail } from '@/shared/components/Thumbnail/Thumbnail';

import { BOOK_LABEL, bookLabel } from '../../../service/service-formatters';

import styles from './ServiceRow.module.css';

type ServiceRowProps = {
  name: string;
  imageUrl: string | null;
  // "Banho · 45 min"
  metaLabel: string;
  priceLabel: string;
  sizesLabel: string | null;
  // Caminho do agendamento (vindo da página: componentes não importam paths)
  bookingTo: string;
  // Clique no "Agendar": a página decide (portão de conta); o href continua valendo para abrir em nova aba
  onBook: (event: MouseEvent<HTMLAnchorElement>) => void;
};

// Linha de serviço (design v1 .service-row): miniatura decorativa, nome (h3), tipo · duração, preço, portes e
// "Agendar" (link com nome "Agendar <serviço>"). < 768 o botão fica abaixo do texto; ≥ 768, à direita.
export function ServiceRow({
  name,
  imageUrl,
  metaLabel,
  priceLabel,
  sizesLabel,
  bookingTo,
  onBook,
}: ServiceRowProps) {
  return (
    <div className={styles.row}>
      <span className={styles.thumb}>
        <Thumbnail key={imageUrl} url={imageUrl} />
      </span>
      <div className={styles.body}>
        <h3 className={styles.name}>{name}</h3>
        <p className={styles.meta}>{metaLabel}</p>
        <p className={styles.price}>{priceLabel}</p>
        {sizesLabel ? <p className={styles.sizes}>{sizesLabel}</p> : null}
      </div>
      <div className={styles.action}>
        <ButtonLink
          to={bookingTo}
          label={BOOK_LABEL}
          aria-label={bookLabel(name)}
          variant="primary"
          onClick={onBook}
        />
      </div>
    </div>
  );
}

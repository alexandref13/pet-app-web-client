import { useState } from 'react';
import { Link } from 'react-router';

import { StoreIcon } from '@/shared/components/Icon/icons';
import { STORE_COVER_HEIGHT_PX, STORE_COVER_WIDTH_PX } from '@/shared/theme/image-sizes';

import styles from './StoreCard.module.css';

type StoreCardProps = {
  name: string;
  imageUrl: string | null;
  // "Bairro, Cidade/UF" ou "Endereço não informado" (formatado por quem usa)
  addressLabel: string;
  // Perfil da loja (caminho vindo da página: componentes não importam paths)
  to: string;
  // Nível do nome quando a página já tem outro h2 acima (padrão h2)
  headingLevel?: 2 | 3;
};

function Placeholder() {
  return (
    <span className={`${styles.cover} ${styles.placeholder}`} aria-hidden="true">
      <StoreIcon />
    </span>
  );
}

// key={url} no pai: uma foto nova começa sem a marca de "falhou"
function Cover({ url }: { url: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <Placeholder />;
  return (
    <img
      className={styles.cover}
      src={url}
      alt=""
      width={STORE_COVER_WIDTH_PX}
      height={STORE_COVER_HEIGHT_PX}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}

// Design v1 .store-card: o cartão inteiro é um link só (nome acessível = nome + linha do endereço); a capa é
// decorativa (a foto, ou o ícone de loja sem foto ou se a imagem falhar). Explorar (WC-003) e Início (WC-012)
export function StoreCard({ name, imageUrl, addressLabel, to, headingLevel = 2 }: StoreCardProps) {
  const Heading = `h${headingLevel}` as const;
  return (
    <Link to={to} className={styles.card}>
      {imageUrl ? <Cover key={imageUrl} url={imageUrl} /> : <Placeholder />}
      <span className={styles.body}>
        <Heading className={styles.name}>{name}</Heading>
        <span className={styles.address}>{addressLabel}</span>
      </span>
    </Link>
  );
}

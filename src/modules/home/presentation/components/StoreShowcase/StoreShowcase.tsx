import { useId } from 'react';

import { ErrorState } from '@/shared/components/ErrorState/ErrorState';
import { Loading } from '@/shared/components/Loading/Loading';
import { StoreCard } from '@/shared/components/StoreCard/StoreCard';

import type { StoreShowcaseController } from '../../../controllers/use-store-showcase';
import {
  LOADING_STORES_LABEL,
  NO_STORES_MESSAGE,
  SEE_ALL_STORES_LABEL,
  SEE_ALL_STORES_SUFFIX,
  SHOWCASE_TITLE,
} from '../../../service/home-copy';
import { SectionHeading } from '../SectionHeading/SectionHeading';

import styles from './StoreShowcase.module.css';

type StoreShowcaseProps = {
  state: StoreShowcaseController;
  // Caminhos vindos da página (componentes não importam paths)
  seeAllTo: string;
  getStoreTo: (storeId: string) => string;
};

// Vitrine "Pet shops" do Início (design v1 · 02): as primeiras lojas de Explorar numa fileira que rola dentro da
// própria lista (a página nunca rola para o lado)
export function StoreShowcase({ state, seeAllTo, getStoreTo }: StoreShowcaseProps) {
  const titleId = useId();
  const { cards } = state;

  let content;
  if (cards && cards.length > 0) {
    content = (
      <ul className={styles.row}>
        {cards.map((card) => (
          <li key={card.id} className={styles.item}>
            <StoreCard
              name={card.name}
              imageUrl={card.imageUrl}
              addressLabel={card.addressLabel}
              to={getStoreTo(card.id)}
              headingLevel={3}
            />
          </li>
        ))}
      </ul>
    );
  } else if (state.isEmpty) {
    content = <p className={styles.empty}>{NO_STORES_MESSAGE}</p>;
  } else if (state.isError) {
    content = <ErrorState message={state.errorMessage} onRetry={state.retry} />;
  } else {
    content = <Loading label={LOADING_STORES_LABEL} />;
  }

  return (
    <section className={styles.section} aria-labelledby={titleId}>
      <SectionHeading
        id={titleId}
        title={SHOWCASE_TITLE}
        link={{ to: seeAllTo, label: SEE_ALL_STORES_LABEL, suffix: SEE_ALL_STORES_SUFFIX }}
      />
      {content}
    </section>
  );
}

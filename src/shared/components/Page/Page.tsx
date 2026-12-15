import type { ReactNode, Ref } from 'react';

import styles from './Page.module.css';
import { useDocumentTitle } from './use-document-title';

type PageProps = {
  title: string;
  actions?: ReactNode;
  // Quando informado, o h1 vira alvo de foco programático (ex.: depois de uma ação que some da tela)
  titleRef?: Ref<HTMLHeadingElement>;
  // h1 só para leitor de tela (continua o primeiro título da página), quando o visual abre com outro destaque
  titleVisuallyHidden?: boolean;
  // Faixa de destaque com fundo em degradê, na largura toda, entre o título e o conteúdo (design v1 · 02 Início)
  hero?: ReactNode;
  children: ReactNode;
};

// Estrutura comum de página: <h1> único, título da aba do navegador, área de ações e o respiro do container
// (16 / 24 ≥ 768 / 32 ≥ 1024, largura máxima de 1200)
export function Page({ title, actions, titleRef, titleVisuallyHidden = false, hero, children }: PageProps) {
  useDocumentTitle(title);

  const isHeaderHidden = titleVisuallyHidden && !actions;

  return (
    <section className={styles.page} aria-labelledby="page-title">
      <header className={`${styles.container} ${isHeaderHidden ? 'visually-hidden' : styles.header}`}>
        <h1
          id="page-title"
          ref={titleRef}
          tabIndex={titleRef ? -1 : undefined}
          className={titleVisuallyHidden ? 'visually-hidden' : styles.title}
        >
          {title}
        </h1>
        {actions ? <div className={styles.actions}>{actions}</div> : null}
      </header>
      {hero ? (
        <div className={styles.hero}>
          <div className={`${styles.container} ${styles.heroInner}`}>{hero}</div>
        </div>
      ) : null}
      <div className={`${styles.container} ${styles.content}`}>{children}</div>
    </section>
  );
}

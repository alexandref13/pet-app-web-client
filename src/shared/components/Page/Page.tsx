import { useEffect, type ReactNode, type Ref } from 'react';

import styles from './Page.module.css';

const APP_NAME = 'Pet App';

type PageProps = {
  title: string;
  actions?: ReactNode;
  // Quando informado, o h1 vira alvo de foco programático (ex.: depois de uma ação que some da tela)
  titleRef?: Ref<HTMLHeadingElement>;
  children: ReactNode;
};

// Estrutura comum de página: <h1> único, título da aba do navegador e área de ações
export function Page({ title, actions, titleRef, children }: PageProps) {
  useEffect(() => {
    document.title = `${title} · ${APP_NAME}`;
  }, [title]);

  return (
    <section className={styles.page} aria-labelledby="page-title">
      <header className={styles.header}>
        <h1 id="page-title" ref={titleRef} tabIndex={titleRef ? -1 : undefined} className={styles.title}>
          {title}
        </h1>
        {actions ? <div className={styles.actions}>{actions}</div> : null}
      </header>
      <div className={styles.content}>{children}</div>
    </section>
  );
}

import type { ReactNode } from 'react';

import styles from './ActionBar.module.css';

type ActionBarProps = {
  // Resumo à esquerda (ex.: "Total" + preço)
  summary: ReactNode;
  // Ação à direita (ex.: Continuar)
  action: ReactNode;
  // A partir de 1024 a barra some (a ação vai para a coluna lateral e só um botão fica na árvore de acessibilidade)
  hideFromDesktop?: boolean;
};

// Barra de ação presa ao pé da tela (design v1 .action-bar). Precisa ser o último filho do conteúdo: sticky ocupa a
// própria altura no fluxo, então nunca cobre o que vem antes; respeita a área segura do aparelho.
export function ActionBar({ summary, action, hideFromDesktop = false }: ActionBarProps) {
  return (
    <div className={`${styles.bar} ${hideFromDesktop ? styles.hideFromDesktop : ''}`}>
      <div className={styles.summary}>{summary}</div>
      <div className={styles.action}>{action}</div>
    </div>
  );
}

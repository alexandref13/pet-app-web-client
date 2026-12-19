import type { MouseEvent } from 'react';

// Clique simples com o botão principal. Com Ctrl/⌘/Shift/Alt ou o botão do meio o navegador trata o link sozinho
// (nova aba/janela, download): quem intercepta o clique deixa esses seguirem o href
export function isPlainLeftClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

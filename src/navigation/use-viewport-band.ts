import { useSyncExternalStore } from 'react';

import { NARROW_QUERY, WIDE_QUERY } from '@/shared/theme/breakpoints';
import { matchesMediaQuery, subscribeMediaQuery } from '@/shared/utils/media-query';

export type ViewportBand = 'narrow' | 'medium' | 'wide';

function subscribe(onChange: () => void): () => void {
  const stopNarrow = subscribeMediaQuery(NARROW_QUERY, onChange);
  const stopWide = subscribeMediaQuery(WIDE_QUERY, onChange);
  return () => {
    stopNarrow();
    stopWide();
  };
}

// Valor primitivo: o snapshot é estável. Sem matchMedia (jsdom) nenhuma das duas casa → o app se comporta como larga.
function getBand(): ViewportBand {
  if (matchesMediaQuery(NARROW_QUERY)) return 'narrow';
  if (matchesMediaQuery(WIDE_QUERY)) return 'wide';
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? 'medium' : 'wide';
}

// Faixa da janela: < 768 estreita (gaveta), 768–1199 média (trilho), ≥ 1200 larga (menu aberto)
export function useViewportBand(): ViewportBand {
  return useSyncExternalStore(subscribe, getBand);
}

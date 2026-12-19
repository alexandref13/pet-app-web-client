import { lazy, type ComponentType } from 'react';

// Página carregada sob demanda (cópia do dashboard): mantém o pacote principal abaixo do teto de 500 kB. Os lazy
// ficam dentro do RouteErrorBoundary + Suspense do SiteLayout ou do GuestOnly (chunk que falha mostra o erro no lugar).
export function lazyPage<K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) {
  return lazy(() => load().then((module) => ({ default: module[name] })));
}

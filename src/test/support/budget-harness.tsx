import { useQueryClient } from '@tanstack/react-query';

import { useClearCacheOnSessionEnd } from '@/app/use-clear-cache-on-session-end';
import { RootRouter } from '@/navigation/RootRouter';

// O que o App.tsx liga: o cache privado some no fim da sessão. Só o componente aqui (react-refresh/only-export-components)
export function BudgetHarness() {
  useClearCacheOnSessionEnd(useQueryClient());
  return <RootRouter />;
}

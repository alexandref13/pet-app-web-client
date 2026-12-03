import { QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { BrowserRouter } from 'react-router';

import { createQueryClient } from './query-client';
import { useClearCacheOnSessionEnd } from './use-clear-cache-on-session-end';

type AppProvidersProps = {
  children: ReactNode;
};

// Um único QueryClient por execução do app
export function AppProviders({ children }: AppProvidersProps) {
  const [queryClient] = useState(createQueryClient);
  useClearCacheOnSessionEnd(queryClient);
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>{children}</BrowserRouter>
    </QueryClientProvider>
  );
}

import { QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';

import { createTestClient } from './query-client';

// QueryClient de teste: sem retry, sem timers de coleta pendurados e com o /me de um administrador
export function QueryWrapper({ children }: { children: ReactNode }) {
  const [client] = useState(createTestClient);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

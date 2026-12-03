import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, type RenderResult } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';

import { createTestClient } from './query-client';

type RenderOptions = {
  // Caminho, ou caminho + estado de navegação (ex.: volta do cadastro para o login)
  route?: string | { pathname: string; state?: unknown };
  // Cliente próprio (ex.: sem /me no cache, para buscar o /me de verdade)
  client?: QueryClient;
};

// QueryClient de teste (sem retry, sem timers de coleta, /me de cliente) + MemoryRouter na rota pedida
export function renderWithProviders(
  ui: ReactElement,
  { route = '/', client = createTestClient() }: RenderOptions = {},
): RenderResult {
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

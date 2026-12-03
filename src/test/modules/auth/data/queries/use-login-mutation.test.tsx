import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';

import { sessionRepository } from '@/data/repository/session-repository';
import { useLoginMutation } from '@/modules/auth/data/queries/use-login-mutation';
import { authApiRepository } from '@/modules/auth/data/repository/auth-api-repository';

vi.mock('@/data/repository/session-repository');
vi.mock('@/modules/auth/data/repository/auth-api-repository');

const tokens = { accessToken: 'a', refreshToken: 'r', expiresInSeconds: 1, refreshExpiresInSeconds: 2 };

function setup() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, ...renderHook(() => useLoginMutation(), { wrapper }) };
}

describe('useLoginMutation', () => {
  it('deve iniciar a sessao com os tokens do login', async () => {
    vi.mocked(authApiRepository.login).mockResolvedValue(tokens);
    const { result } = setup();

    await act(async () => {
      await result.current.mutateAsync({ email: 'a@b.co', password: 'x' });
    });

    expect(sessionRepository.startSession).toHaveBeenCalledExactlyOnceWith(tokens);
  });

  it('nao deve iniciar a sessao quando o login falha', async () => {
    vi.mocked(authApiRepository.login).mockRejectedValue(new Error('falhou'));
    const { result } = setup();

    await act(async () => {
      await expect(result.current.mutateAsync({ email: 'a@b.co', password: 'x' })).rejects.toThrow('falhou');
    });

    expect(sessionRepository.startSession).not.toHaveBeenCalled();
  });

  it('nao deve manter a senha no cache de mutations depois do reset', async () => {
    vi.mocked(authApiRepository.login).mockResolvedValue(tokens);
    const { result, client } = setup();

    await act(async () => {
      await result.current.mutateAsync({ email: 'a@b.co', password: 'senha-secreta' });
      result.current.reset();
    });

    // gcTime: 0 remove a mutation do cache logo depois do reset
    await waitFor(() => expect(client.getMutationCache().getAll()).toHaveLength(0));
  });
});

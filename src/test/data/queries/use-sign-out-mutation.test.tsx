import { act, renderHook } from '@testing-library/react';

import { useSignOutMutation } from '@/data/queries/use-sign-out-mutation';
import { sessionRepository } from '@/data/repository/session-repository';
import { QueryWrapper } from '@/test/support/query-wrapper';

vi.mock('@/data/repository/session-repository');

describe('useSignOutMutation', () => {
  it.each([[null], ['expired' as const]])('deve chamar signOut com o motivo %s', async (reason) => {
    vi.mocked(sessionRepository.signOut).mockResolvedValue();
    const { result } = renderHook(() => useSignOutMutation(), { wrapper: QueryWrapper });

    await act(async () => {
      await result.current.mutateAsync(reason);
    });

    expect(sessionRepository.signOut).toHaveBeenCalledWith(reason);
  });

  it('deve esperar beforeSignOut(reason) antes de signOut e ignorar a rejeicao dele', async () => {
    const order: string[] = [];
    vi.mocked(sessionRepository.signOut).mockImplementation(async () => {
      order.push('signOut');
    });
    const beforeSignOut = vi.fn(async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
      order.push('before');
      throw new Error('falhou');
    });
    const { result } = renderHook(() => useSignOutMutation(beforeSignOut), { wrapper: QueryWrapper });

    await act(async () => {
      await result.current.mutateAsync('expired');
    });

    expect(beforeSignOut).toHaveBeenCalledWith('expired');
    expect(order).toEqual(['before', 'signOut']);
  });
});

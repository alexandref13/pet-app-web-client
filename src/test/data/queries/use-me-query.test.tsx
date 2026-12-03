import { renderHook, waitFor } from '@testing-library/react';

import { createQueryClient } from '@/app/query-client';
import { meKeys } from '@/data/queries/me-keys';
import { FRESHNESS } from '@/data/queries/query-freshness';
import { useMeQuery } from '@/data/queries/use-me-query';
import { meRepository } from '@/data/repository/me-repository';
import { QueryWrapper } from '@/test/support/query-wrapper';
import { makeWrapper } from '@/test/support/query-client';

vi.mock('@/data/repository/me-repository');

describe('useMeQuery', () => {
  it('deve buscar o usuario pelo repository', async () => {
    const user = { id: 'u1', store: { id: 's1', name: 'Loja' } };
    vi.mocked(meRepository.get).mockResolvedValue(user as never);

    const { result } = renderHook(() => useMeQuery(), { wrapper: QueryWrapper });

    await waitFor(() => expect(result.current.data).toEqual(user));
    expect(meRepository.get).toHaveBeenCalledTimes(1);
  });

  describe('frescor do /me (WEB-014 F2)', () => {
    const SECOND_MS = 1000;
    // meRepository esta automockado neste arquivo (toUser tambem): um objeto simples basta
    const adminUser = { id: 'u1', store: { id: 's1', name: 'Loja' } } as never;
    const NOW = new Date('2026-11-29T10:00:00Z').getTime();

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(NOW);
      vi.mocked(meRepository.get).mockResolvedValue(adminUser);
    });
    afterEach(() => vi.useRealTimers());

    // Cliente de producao (staleTime padrao de 30 s): so o staleTime do proprio hook pode segurar a requisicao
    function mountWithAge(ageMs: number) {
      const client = createQueryClient();
      client.setQueryData(meKeys.detail(), adminUser, { updatedAt: NOW - ageMs });
      return renderHook(() => useMeQuery(), { wrapper: makeWrapper(client) });
    }

    it('AC2: o dado de 4:59 ainda vale (nenhum GET /me)', async () => {
      mountWithAge(5 * 60 * SECOND_MS - SECOND_MS);

      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(meRepository.get).not.toHaveBeenCalled();
    });

    it('AC2: o dado de 31 s ainda vale', async () => {
      mountWithAge(31 * SECOND_MS);

      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(meRepository.get).not.toHaveBeenCalled();
    });

    it('AC2: o dado de 5:01 e velho e e refeito uma vez', async () => {
      mountWithAge(FRESHNESS.identity + SECOND_MS);

      await waitFor(() => expect(meRepository.get).toHaveBeenCalledTimes(1));
    });

    it('isReader: dado velho no cache nao dispara requisicao ao montar', async () => {
      const client = createQueryClient();
      client.setQueryData(meKeys.detail(), adminUser, { updatedAt: NOW - 10 * 60_000 });
      renderHook(() => useMeQuery({ isReader: true }), { wrapper: makeWrapper(client) });

      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(meRepository.get).not.toHaveBeenCalled();
    });
  });

  it('deve compor as chaves a partir de meKeys.all', () => {
    expect(meKeys.detail()).toEqual([...meKeys.all, 'detail']);
  });
});

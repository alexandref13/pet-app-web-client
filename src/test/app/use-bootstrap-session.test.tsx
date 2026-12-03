import { act, renderHook, waitFor } from '@testing-library/react';

import { useBootstrapSession } from '@/app/use-bootstrap-session';
import { ApiError, NETWORK_ERROR } from '@/data/datasource/api-error';
import { sessionRepository } from '@/data/repository/session-repository';

vi.mock('@/data/repository/session-repository');

describe('useBootstrapSession', () => {
  it('deve restaurar a sessao uma vez ao montar', async () => {
    vi.mocked(sessionRepository.restoreSession).mockResolvedValue();

    const { result } = await renderHook(() => useBootstrapSession());

    expect(sessionRepository.restoreSession).toHaveBeenCalledTimes(1);
    expect(result.current.isError).toBe(false);
  });

  it('deve expor a mensagem quando a restauracao falha', async () => {
    vi.mocked(sessionRepository.restoreSession)
      .mockRejectedValue(new ApiError({ status: null, code: NETWORK_ERROR, message: 'Sem conexão.' }));

    const { result } = await renderHook(() => useBootstrapSession());

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.errorMessage).toBe('Sem conexão.');
  });

  it('deve tentar de novo e limpar o erro ao chamar retry', async () => {
    vi.mocked(sessionRepository.restoreSession)
      .mockRejectedValueOnce(new ApiError({ status: null, code: NETWORK_ERROR, message: 'Sem conexão.' }))
      .mockResolvedValueOnce();
    const { result } = await renderHook(() => useBootstrapSession());
    await waitFor(() => expect(result.current.isError).toBe(true));

    await act(async () => result.current.retry());

    expect(sessionRepository.restoreSession).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(result.current.isError).toBe(false));
  });
});

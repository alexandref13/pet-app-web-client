import { act, renderHook } from '@testing-library/react';

import { RESEND_AVAILABLE_ANNOUNCEMENT, useResendCountdown } from '@/modules/auth/controllers/use-resend-countdown';

describe('useResendCountdown', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('comeca com 60 s, conta pelo relogio e anuncia quando libera', () => {
    const { result } = renderHook(() => useResendCountdown());
    expect(result.current).toMatchObject({ secondsLeft: 60, isCoolingDown: true, announcement: '' });

    act(() => vi.advanceTimersByTime(59_000));
    expect(result.current.secondsLeft).toBe(1);

    act(() => vi.advanceTimersByTime(1_000));
    expect(result.current).toMatchObject({ secondsLeft: 0, isCoolingDown: false, announcement: RESEND_AVAILABLE_ANNOUNCEMENT });
  });

  it('com espera inicial 0 libera na hora, sem anunciar', () => {
    const { result } = renderHook(() => useResendCountdown({ initialSeconds: 0 }));

    expect(result.current).toMatchObject({ secondsLeft: 0, isCoolingDown: false, announcement: '' });
  });

  it('restart usa a espera pedida (ex.: Retry-After) e limpa o anuncio', () => {
    const { result } = renderHook(() => useResendCountdown({ initialSeconds: 0 }));

    act(() => result.current.restart(5));
    expect(result.current).toMatchObject({ secondsLeft: 5, isCoolingDown: true, announcement: '' });

    act(() => vi.advanceTimersByTime(5_000));
    expect(result.current.isCoolingDown).toBe(false);
  });
});

import { setupSessionBridge } from '@/app/setup-session-bridge';
import { getSessionBridge } from '@/data/datasource/session-bridge';
import { sessionRepository } from '@/data/repository/session-repository';
import { initialSessionState, useSessionStore } from '@/store/use-session-store';

vi.mock('@/data/repository/session-repository', () => ({
  sessionRepository: { refreshSession: vi.fn(), clearLocalSession: vi.fn(), signOut: vi.fn() },
}));

describe('setupSessionBridge', () => {
  it('deve registrar a ponte: clearSession expira a sessao', async () => {
    setupSessionBridge();
    const bridge = getSessionBridge();

    await bridge?.clearSession();

    expect(sessionRepository.clearLocalSession).toHaveBeenCalledWith('expired');
  });

  it.each([
    ['unknown', false],
    ['unauthenticated', false],
    ['authenticated', true],
  ] as const)('hasSession segue o status da sessao (%s → %s)', (status, expected) => {
    setupSessionBridge();
    useSessionStore.setState({ ...initialSessionState, status });

    expect(getSessionBridge()?.hasSession?.()).toBe(expected);
  });
});

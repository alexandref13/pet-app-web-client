import { setupSessionBridge } from '@/app/setup-session-bridge';
import { getSessionBridge } from '@/data/datasource/session-bridge';
import { sessionRepository } from '@/data/repository/session-repository';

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
});

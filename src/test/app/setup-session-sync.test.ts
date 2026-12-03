import { setupSessionSync } from '@/app/setup-session-sync';
import { sessionRepository } from '@/data/repository/session-repository';

vi.mock('@/data/repository/session-repository', () => ({
  sessionRepository: { startCrossTabSync: vi.fn() },
}));

describe('setupSessionSync', () => {
  it('deve ligar a sincronizacao entre abas uma unica vez', () => {
    setupSessionSync();
    setupSessionSync();

    expect(sessionRepository.startCrossTabSync).toHaveBeenCalledTimes(1);
  });
});

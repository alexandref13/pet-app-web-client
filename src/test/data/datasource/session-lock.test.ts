import { TIMEOUT } from '@/data/datasource/api-error';
import { SESSION_LOCK_NAME, withSessionLock } from '@/data/datasource/session-lock';

function setLocks(value: unknown): void {
  Object.defineProperty(navigator, 'locks', { configurable: true, value });
}

describe('withSessionLock', () => {
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'locks');
  });

  it('deve rodar a tarefa direto quando nao ha navigator.locks', async () => {
    await expect(withSessionLock(async () => 'ok')).resolves.toBe('ok');
    await expect(
      withSessionLock(async () => {
        throw new Error('falhou');
      }),
    ).rejects.toThrow('falhou');
  });

  it('deve pedir o lock exclusivo com o nome da sessao', async () => {
    const request = vi.fn((_name: string, _options: unknown, callback: () => Promise<unknown>) => callback());
    setLocks({ request });

    await expect(withSessionLock(async () => 'valor')).resolves.toBe('valor');

    expect(request).toHaveBeenCalledWith(SESSION_LOCK_NAME, expect.objectContaining({ mode: 'exclusive' }), expect.any(Function));
  });

  it('deve rodar duas tarefas uma depois da outra', async () => {
    let tail: Promise<unknown> = Promise.resolve();
    setLocks({
      request: (_name: string, _options: unknown, callback: () => Promise<unknown>) => {
        const run = tail.then(() => callback());
        tail = run.catch(() => undefined);
        return run;
      },
    });
    const events: string[] = [];
    let releaseFirst: () => void = () => undefined;
    const first = withSessionLock(
      () =>
        new Promise<void>((resolve) => {
          events.push('first:start');
          releaseFirst = () => {
            events.push('first:end');
            resolve();
          };
        }),
    );
    const second = withSessionLock(async () => {
      events.push('second:start');
    });

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(events).toEqual(['first:start']);
    releaseFirst();
    await Promise.all([first, second]);

    expect(events).toEqual(['first:start', 'first:end', 'second:start']);
  });

  it('deve rejeitar ApiError TIMEOUT quando o lock nao e obtido a tempo', async () => {
    setLocks({
      request: async () => {
        throw new DOMException('timeout', 'TimeoutError');
      },
    });

    await expect(withSessionLock(async () => 'x')).rejects.toMatchObject({ code: TIMEOUT, status: null });
  });
});

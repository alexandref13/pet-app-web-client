import { REFRESH_TOKEN_KEY, tokenStorage } from '@/data/datasource/token-storage';

describe('tokenStorage', () => {
  it('deve salvar, ler e apagar o refresh token no localStorage', async () => {
    await tokenStorage.saveRefreshToken('refresh-1');
    expect(localStorage.getItem(REFRESH_TOKEN_KEY)).toBe('refresh-1');
    expect(await tokenStorage.getRefreshToken()).toBe('refresh-1');

    await tokenStorage.clear();

    expect(await tokenStorage.getRefreshToken()).toBeNull();
  });
});

describe('tokenStorage.subscribeToExternalChanges', () => {
  function dispatchStorage(init: StorageEventInit): void {
    window.dispatchEvent(new StorageEvent('storage', { storageArea: localStorage, ...init }));
  }

  it.each([
    ['added', null, 'refresh-1'],
    ['removed', 'refresh-1', null],
    ['rotated', 'refresh-1', 'refresh-2'],
  ])('deve notificar %s', (expected, oldValue, newValue) => {
    const listener = vi.fn();
    const unsubscribe = tokenStorage.subscribeToExternalChanges(listener);

    dispatchStorage({ key: REFRESH_TOKEN_KEY, oldValue, newValue });

    expect(listener).toHaveBeenCalledExactlyOnceWith(expected);
    unsubscribe();
  });

  it('deve ignorar outras chaves e outras areas de armazenamento', () => {
    const listener = vi.fn();
    const unsubscribe = tokenStorage.subscribeToExternalChanges(listener);

    dispatchStorage({ key: 'outra', oldValue: null, newValue: 'x' });
    dispatchStorage({ key: REFRESH_TOKEN_KEY, oldValue: null, newValue: 'x', storageArea: sessionStorage });

    expect(listener).not.toHaveBeenCalled();
    unsubscribe();
  });

  it('deve tratar o storage limpo como removed so se nao ha token guardado', async () => {
    const listener = vi.fn();
    const unsubscribe = tokenStorage.subscribeToExternalChanges(listener);

    dispatchStorage({ key: null });
    expect(listener).toHaveBeenCalledExactlyOnceWith('removed');

    listener.mockClear();
    await tokenStorage.saveRefreshToken('refresh-1');
    dispatchStorage({ key: null });
    expect(listener).not.toHaveBeenCalled();
    unsubscribe();
  });

  it('deve parar de notificar depois de cancelar', () => {
    const listener = vi.fn();
    tokenStorage.subscribeToExternalChanges(listener)();

    dispatchStorage({ key: REFRESH_TOKEN_KEY, oldValue: 'a', newValue: null });

    expect(listener).not.toHaveBeenCalled();
  });
});

import { THEME_KEY, uiPreferencesStorage } from '@/data/datasource/ui-preferences-storage';

describe('uiPreferencesStorage', () => {
  it('usa a chave no estilo do projeto', () => {
    expect(THEME_KEY).toBe('petapp.theme');
  });

  it.each([THEME_KEY] as const)('lê e grava o texto da chave %s', (key) => {
    expect(uiPreferencesStorage.read(key)).toBeNull();

    uiPreferencesStorage.write(key, 'dark');

    expect(localStorage.getItem(key)).toBe('dark');
    expect(uiPreferencesStorage.read(key)).toBe('dark');
  });

  it('avisa em evento storage da chave e em clear(), e ignora outras chaves', () => {
    const listener = vi.fn();
    const unsubscribe = uiPreferencesStorage.subscribe(listener);

    window.dispatchEvent(new StorageEvent('storage', { key: 'outra' }));
    expect(listener).not.toHaveBeenCalled();
    window.dispatchEvent(new StorageEvent('storage', { key: THEME_KEY }));
    window.dispatchEvent(new StorageEvent('storage', { key: null }));
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    window.dispatchEvent(new StorageEvent('storage', { key: THEME_KEY }));
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('sobrevive a um localStorage que lança', () => {
    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('cheio');
    });

    expect(uiPreferencesStorage.read(THEME_KEY)).toBeNull();
    expect(() => uiPreferencesStorage.write(THEME_KEY, 'dark')).not.toThrow();
    getItem.mockRestore();
    setItem.mockRestore();
  });
});

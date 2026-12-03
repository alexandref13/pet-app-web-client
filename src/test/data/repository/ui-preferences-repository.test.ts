import { toThemePreference, uiPreferencesRepository } from '@/data/repository/ui-preferences-repository';

describe('toThemePreference', () => {
  it.each(['system', 'light', 'dark'])('aceita %s', (value) => {
    expect(toThemePreference(value)).toBe(value);
  });

  it.each([null, '', 'xyz', 'DARK', 'toString', '{"a":1}'])('valor %s volta a "system"', (value) => {
    expect(toThemePreference(value)).toBe('system');
  });
});

describe('uiPreferencesRepository', () => {
  it('começa nos padrões', () => {
    expect(uiPreferencesRepository.getTheme()).toBe('system');
  });

  it('grava na hora na chave certa e avisa a própria aba', () => {
    const listener = vi.fn();
    const unsubscribe = uiPreferencesRepository.subscribe(listener);

    uiPreferencesRepository.saveTheme('dark');

    expect(listener).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem('petapp.theme')).toBe('dark');
    expect(uiPreferencesRepository.getTheme()).toBe('dark');
    unsubscribe();
  });

  it('um valor inválido guardado lê como padrão', () => {
    localStorage.setItem('petapp.theme', 'xyz');

    expect(uiPreferencesRepository.getTheme()).toBe('system');
  });

  it('avisa quando outra aba muda a chave (storage) e em clear(), e para depois de cancelar', () => {
    const listener = vi.fn();
    const unsubscribe = uiPreferencesRepository.subscribe(listener);

    window.dispatchEvent(new StorageEvent('storage', { key: 'petapp.theme' }));
    window.dispatchEvent(new StorageEvent('storage', { key: null }));
    window.dispatchEvent(new StorageEvent('storage', { key: 'outra' }));
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    uiPreferencesRepository.saveTheme('light');
    window.dispatchEvent(new StorageEvent('storage', { key: 'petapp.theme' }));
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('com localStorage bloqueado lê os padrões e não lança ao gravar', () => {
    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado');
    });
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('cheio');
    });

    expect(uiPreferencesRepository.getTheme()).toBe('system');
    expect(() => uiPreferencesRepository.saveTheme('dark')).not.toThrow();
    getItem.mockRestore();
    setItem.mockRestore();
  });
});

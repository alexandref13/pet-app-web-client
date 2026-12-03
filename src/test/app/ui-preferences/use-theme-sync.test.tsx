import { act, renderHook } from '@testing-library/react';

import { useThemeSync } from '@/app/ui-preferences/use-theme-sync';
import { uiPreferencesRepository } from '@/data/repository/ui-preferences-repository';
import { installMatchMedia, type MatchMediaControl } from '@/test/support/match-media';

const root = document.documentElement;

describe('useThemeSync', () => {
  let media: MatchMediaControl;

  beforeEach(() => {
    media = installMatchMedia({ width: 1440, prefersDark: false });
  });

  afterEach(() => {
    media.restore();
    root.removeAttribute('data-theme');
    root.style.colorScheme = '';
  });

  it('aplica o tema ao montar: sistema com o aparelho claro', () => {
    renderHook(() => useThemeSync());

    expect(root).toHaveAttribute('data-theme', 'light');
    expect(root.style.colorScheme).toBe('light');
  });

  it('aplica o tema ao montar: a preferência salva', () => {
    localStorage.setItem('petapp.theme', 'dark');

    renderHook(() => useThemeSync());

    expect(root).toHaveAttribute('data-theme', 'dark');
    expect(root.style.colorScheme).toBe('dark');
  });

  it('aparelho escuro com "Sistema": começa escuro e segue as trocas do aparelho sem recarregar', () => {
    media.setPrefersDark(true);
    renderHook(() => useThemeSync());
    expect(root).toHaveAttribute('data-theme', 'dark');

    media.setPrefersDark(false);
    expect(root).toHaveAttribute('data-theme', 'light');

    media.setPrefersDark(true);
    expect(root).toHaveAttribute('data-theme', 'dark');
  });

  it.each(['light', 'dark'] as const)('com "%s" salvo, a troca do aparelho não muda nada', (preference) => {
    localStorage.setItem('petapp.theme', preference);
    renderHook(() => useThemeSync());
    expect(root).toHaveAttribute('data-theme', preference);

    media.setPrefersDark(true);
    expect(root).toHaveAttribute('data-theme', preference);

    media.setPrefersDark(false);
    expect(root).toHaveAttribute('data-theme', preference);
  });

  it('salvar na mesma aba aplica na hora', () => {
    renderHook(() => useThemeSync());
    expect(root).toHaveAttribute('data-theme', 'light');

    act(() => uiPreferencesRepository.saveTheme('dark'));
    expect(root).toHaveAttribute('data-theme', 'dark');

    act(() => uiPreferencesRepository.saveTheme('light'));
    expect(root).toHaveAttribute('data-theme', 'light');
  });

  it('a troca feita em outra aba (evento storage) aplica sem recarregar', () => {
    renderHook(() => useThemeSync());
    expect(root).toHaveAttribute('data-theme', 'light');

    localStorage.setItem('petapp.theme', 'dark');
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: 'petapp.theme', newValue: 'dark' }));
    });

    expect(root).toHaveAttribute('data-theme', 'dark');
    expect(root.style.colorScheme).toBe('dark');
  });

  it('sem matchMedia (jsdom) o sistema vale claro', () => {
    media.restore();

    renderHook(() => useThemeSync());

    expect(root).toHaveAttribute('data-theme', 'light');
  });
});

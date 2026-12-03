import { act, renderHook } from '@testing-library/react';

import { useUiPreferences } from '@/app/ui-preferences/use-ui-preferences';

describe('useUiPreferences', () => {
  it('começa no tema do sistema', () => {
    const { result } = renderHook(() => useUiPreferences());

    expect(result.current.theme.preference).toBe('system');
  });

  it('lê o que está salvo e ignora valor inválido', () => {
    localStorage.setItem('petapp.theme', 'dark');
    expect(renderHook(() => useUiPreferences()).result.current.theme.preference).toBe('dark');

    localStorage.setItem('petapp.theme', 'xyz');
    expect(renderHook(() => useUiPreferences()).result.current.theme.preference).toBe('system');
  });

  it('onChange grava na hora e a preferência acompanha', () => {
    const { result } = renderHook(() => useUiPreferences());

    act(() => result.current.theme.onChange('light'));

    expect(localStorage.getItem('petapp.theme')).toBe('light');
    expect(result.current.theme.preference).toBe('light');
  });

  it('acompanha a troca feita em outra aba', () => {
    const { result } = renderHook(() => useUiPreferences());

    localStorage.setItem('petapp.theme', 'dark');
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: 'petapp.theme' }));
    });

    expect(result.current.theme.preference).toBe('dark');
  });
});

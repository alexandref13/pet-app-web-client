import { applyTheme, PREFERS_DARK_QUERY, resolveTheme } from '@/app/ui-preferences/theme-document';

describe('resolveTheme', () => {
  it.each([
    ['system', true, 'dark'],
    ['system', false, 'light'],
    ['light', true, 'light'],
    ['light', false, 'light'],
    ['dark', true, 'dark'],
    ['dark', false, 'dark'],
  ] as const)('%s com aparelho escuro=%s resulta em %s', (preference, prefersDark, expected) => {
    expect(resolveTheme(preference, prefersDark)).toBe(expected);
  });
});

describe('applyTheme', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.style.colorScheme = '';
  });

  it('põe data-theme e color-scheme no elemento', () => {
    applyTheme(document.documentElement, 'dark');

    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(document.documentElement.style.colorScheme).toBe('dark');

    applyTheme(document.documentElement, 'light');

    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
    expect(document.documentElement.style.colorScheme).toBe('light');
  });

  it('a consulta do aparelho é a do prefers-color-scheme escuro', () => {
    expect(PREFERS_DARK_QUERY).toBe('(prefers-color-scheme: dark)');
  });
});

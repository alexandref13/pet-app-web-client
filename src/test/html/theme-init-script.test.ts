import { readFileSync } from 'node:fs';

import { resolveTheme } from '@/app/ui-preferences/theme-document';
import { THEME_KEY } from '@/data/datasource/ui-preferences-storage';
import { toThemePreference } from '@/data/repository/ui-preferences-repository';

// O script do index.html roda antes da primeira pintura (AC3): aqui ele é extraído entre os marcadores e executado
// contra dublês, e o resultado tem de ser o mesmo do resolveTheme do app.
const html = readFileSync('index.html', 'utf8');
const match = /<!-- theme-init:start -->\s*<script>([\s\S]*?)<\/script>\s*<!-- theme-init:end -->/.exec(html);
const source = match?.[1] ?? '';

type Raw = 'light' | 'dark' | 'system' | 'xyz' | 'absent' | 'throws';
type MatchMediaMode = true | false | 'missing';

function run(raw: Raw, prefersDark: MatchMediaMode) {
  const attributes = new Map<string, string>();
  const root = { setAttribute: (name: string, value: string) => attributes.set(name, value), style: { colorScheme: '' } };
  const queries: string[] = [];
  const localStorageFake = {
    getItem(key: string): string | null {
      if (raw === 'throws') throw new Error('blocked');
      if (key !== THEME_KEY) return null;
      return raw === 'absent' ? null : raw;
    },
  };
  const windowFake =
    prefersDark === 'missing'
      ? {}
      : {
          matchMedia: (query: string) => {
            queries.push(query);
            return { matches: prefersDark };
          },
        };
  new Function('document', 'window', 'localStorage', source)({ documentElement: root }, windowFake, localStorageFake);
  return { dataTheme: attributes.get('data-theme'), colorScheme: root.style.colorScheme, queries };
}

describe('script de tema do index.html', () => {
  it('existe entre os marcadores', () => {
    expect(source).toContain('petapp.theme');
    expect(html).toContain('<meta name="color-scheme" content="light dark" />');
  });

  it('usa a mesma chave de armazenamento do app', () => {
    expect(source).toContain(`'${THEME_KEY}'`);
  });

  const raws: Raw[] = ['light', 'dark', 'system', 'absent', 'xyz', 'throws'];
  const modes: MatchMediaMode[] = [true, false, 'missing'];
  const cases = raws.flatMap((raw) => modes.map((mode) => [raw, mode] as const));

  it.each(cases)('armazenado %s, aparelho escuro %s: igual ao resolveTheme do app', (raw, mode) => {
    const stored = raw === 'absent' || raw === 'throws' ? null : raw;
    const expected = resolveTheme(toThemePreference(stored), mode === true);

    const result = run(raw, mode);

    expect(result.dataTheme).toBe(expected);
    expect(result.colorScheme).toBe(expected);
  });

  it('claro e escuro salvos não consultam o aparelho', () => {
    expect(run('dark', false).dataTheme).toBe('dark');
    expect(run('light', true).dataTheme).toBe('light');
  });

  it('sem matchMedia, sistema vira claro', () => {
    expect(run('system', 'missing').dataTheme).toBe('light');
  });
});

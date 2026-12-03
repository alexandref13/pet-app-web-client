import { readFileSync } from 'node:fs';

import {
  contrastRatio,
  parseColor,
  parseTokenBlocks,
  readThemeTokens,
  resolveToken,
  type ThemeTokens,
} from '../../support/contrast';

const css = readFileSync('src/shared/theme/tokens.css', 'utf8');
const tokens = readThemeTokens(css);

const SURFACES = [
  '--color-bg-canvas',
  '--color-bg-surface',
  '--color-bg-surface-raised',
  '--color-bg-surface-overlay',
  '--color-bg-subtle',
  '--color-bg-hover',
  '--color-bg-selected',
] as const;
const STRONG_SURFACES = [
  '--color-bg-canvas',
  '--color-bg-surface',
  '--color-bg-surface-raised',
  '--color-bg-surface-overlay',
] as const;
const STATUSES = ['success', 'danger', 'warning', 'info'] as const;

type Pair = { fg: string; bg: string; min: number };

function pairs(): Pair[] {
  const text = 4.5;
  const ui = 3;
  const list: Pair[] = [];
  for (const bg of SURFACES) {
    list.push({ fg: '--color-text', bg, min: text }, { fg: '--color-text-muted', bg, min: text });
  }
  for (const bg of ['--color-bg-canvas', '--color-bg-surface', '--color-bg-surface-overlay', '--color-bg-selected']) {
    list.push({ fg: '--color-primary', bg, min: text });
  }
  for (const bg of ['--color-primary', '--color-primary-hover', '--color-primary-pressed']) {
    list.push({ fg: '--color-text-on-primary', bg, min: text });
  }
  for (const status of STATUSES) {
    list.push({ fg: '--color-text-on-solid', bg: `--color-${status}-solid`, min: text });
    for (const bg of [`--color-${status}-bg`, '--color-bg-surface', '--color-bg-surface-overlay']) {
      list.push({ fg: `--color-${status}-fg`, bg, min: text });
    }
  }
  for (const bg of STRONG_SURFACES) list.push({ fg: '--color-border-strong', bg, min: ui });
  for (const bg of [...STRONG_SURFACES, '--color-bg-selected']) list.push({ fg: '--color-focus-ring', bg, min: ui });
  list.push({ fg: '--color-primary', bg: '--color-bg-surface', min: ui });
  return list;
}

function ratio(source: ThemeTokens, theme: 'light' | 'dark', pair: Pair): number {
  return contrastRatio(
    parseColor(resolveToken(source, theme, pair.fg)),
    parseColor(resolveToken(source, theme, pair.bg)),
  );
}

describe('contraste dos tokens semânticos', () => {
  describe.each(['light', 'dark'] as const)('tema %s', (theme) => {
    it.each(pairs().map((pair) => [`${pair.fg} sobre ${pair.bg} >= ${pair.min}`, pair] as const))('%s', (_label, pair) => {
      expect(ratio(tokens, theme, pair)).toBeGreaterThanOrEqual(pair.min);
    });
  });

  it('falha quando um token da lista não existe em um dos temas', () => {
    const missing: ThemeTokens = {
      light: new Map([...tokens.light].filter(([name]) => name !== '--color-text-muted')),
      dark: new Map([...tokens.dark].filter(([name]) => name !== '--color-text-muted')),
    };

    expect(() => ratio(missing, 'dark', { fg: '--color-text-muted', bg: '--color-bg-surface', min: 4.5 })).toThrow(
      /token ausente/,
    );
  });

  it('todo token semântico da lista existe nos dois temas (o escuro redefine cada um)', () => {
    const names = new Set(pairs().flatMap((pair) => [pair.fg, pair.bg]));
    for (const name of names) {
      expect(tokens.light.has(name), `${name} no claro`).toBe(true);
      expect(tokens.dark.has(name), `${name} no escuro`).toBe(true);
    }
  });
});

describe('arquitetura dos tokens (AC13)', () => {
  // Nomes antigos removidos no fim da fase B (WEB-018 AC21)
  const REMOVED_ALIASES = [
    '--color-background',
    '--color-surface',
    '--color-on-primary',
    '--color-danger',
    '--color-success',
    '--color-disabled',
  ];

  it('o bloco escuro redefine só tokens semânticos', () => {
    for (const name of tokens.dark.keys()) {
      expect(name, name).toMatch(/^--(color|shadow)-/);
      expect(name, name).not.toMatch(/^--palette-/);
      expect(REMOVED_ALIASES, name).not.toContain(name);
      expect(tokens.light.has(name), `${name} existe no claro`).toBe(true);
    }
  });

  it('o escuro não redefine nenhum primitivo, medida ou espaço', () => {
    const forbidden = [...tokens.dark.keys()].filter((name) => /^--(palette|space|tabbar|header|z|font|radius)-/.test(name));

    expect(forbidden).toEqual([]);
  });

  it('os nomes antigos de cor não existem mais (AC21)', () => {
    for (const alias of REMOVED_ALIASES) {
      expect(tokens.light.has(alias), alias).toBe(false);
      expect(tokens.dark.has(alias), alias).toBe(false);
    }
  });

  it('há primitivos e o tema escuro tem só um bloco', () => {
    const palette = [...tokens.light.keys()].filter((name) => name.startsWith('--palette-'));
    const darkBlocks = parseTokenBlocks(css).filter((block) => block.selector === ":root[data-theme='dark']");

    expect(palette.length).toBeGreaterThan(40);
    expect(darkBlocks).toHaveLength(1);
  });
});

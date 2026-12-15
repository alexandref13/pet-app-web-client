import { readFileSync } from 'node:fs';

import { contrastRatio, parseColor, readLightTokens, resolveToken, type TokenMap } from '../../support/contrast';

// Contraste WCAG AA dos tokens do tema claro (o único desde a WC-014): texto ≥ 4,5:1, bordas de controle e foco ≥ 3:1
const css = readFileSync('src/shared/theme/tokens.css', 'utf8');
const tokens = readLightTokens(css);

const SURFACES = [
  '--color-bg-page',
  '--color-bg-canvas',
  '--color-bg-surface',
  '--color-bg-surface-raised',
  '--color-bg-surface-overlay',
  '--color-bg-subtle',
  '--color-bg-hover',
  '--color-bg-selected',
] as const;
const STRONG_SURFACES = [
  '--color-bg-page',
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
  // Laranja em texto: links, item ativo do menu e da barra de abas, botão quiet
  for (const bg of ['--color-bg-canvas', '--color-bg-surface', '--color-bg-page', '--color-bg-selected', '--color-bg-subtle']) {
    list.push({ fg: '--color-primary-fg', bg, min: text });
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
  for (const bg of [...STRONG_SURFACES, '--color-bg-selected']) {
    list.push({ fg: '--color-border-strong', bg, min: ui }, { fg: '--color-focus-ring', bg, min: ui });
  }
  list.push({ fg: '--color-primary', bg: '--color-bg-surface', min: ui });
  return list;
}

function ratio(source: TokenMap, pair: Pair): number {
  return contrastRatio(parseColor(resolveToken(source, pair.fg)), parseColor(resolveToken(source, pair.bg)));
}

describe('contraste dos tokens semânticos (tema claro)', () => {
  it.each(pairs().map((pair) => [`${pair.fg} sobre ${pair.bg} >= ${pair.min}`, pair] as const))('%s', (_label, pair) => {
    expect(ratio(tokens, pair)).toBeGreaterThanOrEqual(pair.min);
  });

  it('falha quando um token da lista não existe', () => {
    const missing: TokenMap = new Map([...tokens].filter(([name]) => name !== '--color-text-muted'));

    expect(() => ratio(missing, { fg: '--color-text-muted', bg: '--color-bg-surface', min: 4.5 })).toThrow(/token ausente/);
  });

  it('os ajustes de contraste do design continuam (erro #b42318, borda forte ≥ 3:1)', () => {
    expect(resolveToken(tokens, '--color-danger-fg')).toBe('#b42318');
    expect(ratio(tokens, { fg: '--color-border-strong', bg: '--color-bg-canvas', min: 3 })).toBeGreaterThanOrEqual(3);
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

  it('os nomes antigos de cor não existem mais (AC21)', () => {
    for (const alias of REMOVED_ALIASES) {
      expect(tokens.has(alias), alias).toBe(false);
    }
  });

  it('todo semântico de cor aponta para um primitivo ou é um valor de sobreposição', () => {
    for (const [name, value] of tokens) {
      if (!name.startsWith('--color-')) continue;
      expect(value, name).toMatch(/^(var\(--palette-[a-z0-9-]+\)|rgb\(.+\))$/);
    }
  });
});

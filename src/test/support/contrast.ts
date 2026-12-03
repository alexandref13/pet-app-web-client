// Leitura de tokens.css e razão de contraste WCAG para o teste de contraste (WEB-018).
// Só código de teste: o Vitest troca CSS por texto vazio, então quem chama lê o arquivo com readFileSync.
export type TokenMap = ReadonlyMap<string, string>;

export type ThemeTokens = { light: TokenMap; dark: TokenMap };

const LIGHT_SELECTOR = ':root';
const DARK_SELECTOR = ":root[data-theme='dark']";

function stripComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

function parseDeclarations(body: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const part of body.split(';')) {
    const index = part.indexOf(':');
    if (index === -1) continue;
    const name = part.slice(0, index).trim();
    if (name.startsWith('--')) map.set(name, part.slice(index + 1).trim());
  }
  return map;
}

// Blocos folha (sem chaves dentro) em ordem; o primeiro ":root" é o claro, o do @media vem depois
export function parseTokenBlocks(css: string): { selector: string; declarations: Map<string, string> }[] {
  const blocks: { selector: string; declarations: Map<string, string> }[] = [];
  const pattern = /([^{}]+)\{([^{}]*)\}/g;
  for (const match of stripComments(css).matchAll(pattern)) {
    blocks.push({ selector: match[1].trim(), declarations: parseDeclarations(match[2]) });
  }
  return blocks;
}

export function readThemeTokens(css: string): ThemeTokens {
  const blocks = parseTokenBlocks(css);
  const light = blocks.find((block) => block.selector === LIGHT_SELECTOR);
  const dark = blocks.find((block) => block.selector === DARK_SELECTOR);
  if (!light || !dark) throw new Error('tokens.css sem bloco :root ou :root[data-theme=dark]');
  return { light: light.declarations, dark: dark.declarations };
}

export function resolveToken(tokens: ThemeTokens, theme: 'light' | 'dark', name: string): string {
  let current = `var(${name})`;
  for (let depth = 0; depth < 10; depth += 1) {
    const reference = /^var\((--[a-z0-9-]+)\)$/.exec(current);
    if (!reference) return current;
    const value = (theme === 'dark' ? tokens.dark.get(reference[1]) : undefined) ?? tokens.light.get(reference[1]);
    if (value === undefined) throw new Error(`token ausente no tema ${theme}: ${reference[1]}`);
    current = value;
  }
  throw new Error(`referência circular em ${name}`);
}

export type Rgb = readonly [number, number, number];

export function parseColor(value: string): Rgb {
  const hex = /^#([0-9a-f]{6})$/i.exec(value);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  throw new Error(`cor não suportada no teste: ${value}`);
}

function channel(value: number): number {
  const s = value / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function luminance([r, g, b]: Rgb): number {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a: Rgb, b: Rgb): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

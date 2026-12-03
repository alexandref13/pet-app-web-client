import { readFileSync } from 'node:fs';

import { BREAKPOINTS, NARROW_QUERY, WIDE_QUERY } from '@/shared/theme/breakpoints';

// Os arquivos de fonte, o @font-face e o preload do index.html têm de falar do mesmo arquivo (um download só).
const FONT_DIR = 'src/shared/theme/fonts';
const LATIN = 'inter-latin-wght-normal.woff2';
const LATIN_EXT = 'inter-latin-ext-wght-normal.woff2';
const MAX_LATIN_BYTES = 100_000;

function magic(file: string): string {
  return String.fromCharCode(...readFileSync(`${FONT_DIR}/${file}`).slice(0, 4));
}

describe('fontes Inter', () => {
  it.each([LATIN, LATIN_EXT])('%s existe e é um WOFF2', (file) => {
    expect(magic(file)).toBe('wOF2');
  });

  it('o arquivo latin tem menos de 100 kB', () => {
    expect(readFileSync(`${FONT_DIR}/${LATIN}`).byteLength).toBeLessThan(MAX_LATIN_BYTES);
  });

  it('a licença OFL está versionada junto', () => {
    expect(readFileSync(`${FONT_DIR}/OFL.txt`, 'utf8')).toContain('SIL Open Font License');
  });

  it('fonts.css usa os dois arquivos, com unicode-range e a fonte de reserva', () => {
    const css = readFileSync('src/shared/theme/fonts.css', 'utf8');

    expect(css).toContain(`url('./fonts/${LATIN}')`);
    expect(css).toContain(`url('./fonts/${LATIN_EXT}')`);
    expect(css.match(/unicode-range:/g)).toHaveLength(2);
    expect(css).toContain("font-family: 'Inter Fallback'");
    expect(css.match(/font-display: swap/g)).toHaveLength(2);
  });

  it('o preload do index.html aponta para o mesmo arquivo latin do @font-face, como fonte com crossorigin', () => {
    const html = readFileSync('index.html', 'utf8');
    const preload = /<link rel="preload"[^>]*>/.exec(html)?.[0] ?? '';

    expect(preload).toContain(`href="/src/shared/theme/fonts/${LATIN}"`);
    expect(preload).toContain('as="font"');
    expect(preload).toContain('type="font/woff2"');
    expect(preload).toContain('crossorigin');
    expect(html.match(/rel="preload"/g)).toHaveLength(1);
  });

  it('a família do tema começa por Inter e a reserva com as métricas dela', () => {
    const tokens = readFileSync('src/shared/theme/tokens.css', 'utf8');

    expect(tokens).toContain("--font-family: 'Inter', 'Inter Fallback', system-ui");
  });
});

describe('breakpoints.ts × CSS', () => {
  it('as consultas são os literais usados nos @media', () => {
    expect(BREAKPOINTS).toEqual({ md: 768, lg: 1200 });
    expect(NARROW_QUERY).toBe(`(max-width: ${BREAKPOINTS.md - 0.02}px)`);
    expect(WIDE_QUERY).toBe(`(min-width: ${BREAKPOINTS.lg}px)`);
  });

  it('o CSS repete os mesmos números (barra de abas até md; faixa média nos tokens)', () => {
    const nav = readFileSync('src/navigation/SiteLayout/SiteNav.module.css', 'utf8');
    const tokens = readFileSync('src/shared/theme/tokens.css', 'utf8');

    expect(nav).toContain(`@media (min-width: ${BREAKPOINTS.md}px)`);
    expect(tokens).toContain(`@media (min-width: ${BREAKPOINTS.md}px) and (max-width: ${BREAKPOINTS.lg - 0.02}px)`);
  });
});

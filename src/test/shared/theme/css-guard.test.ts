import { readFileSync } from 'node:fs';

import { parseTokenBlocks } from '../../support/contrast';

// Guarda dos estilos (WEB-018 AC15): módulos CSS e global.css só usam tokens semânticos, sem cor solta
// e só com os breakpoints do projeto. O Vitest troca CSS por texto vazio, então os arquivos vêm do disco.
const MODULE_FILES = Object.keys(import.meta.glob('/src/**/*.module.css')).sort();
const GUARDED_FILES = [...MODULE_FILES, '/src/shared/theme/global.css'];

// Nomes antigos de cor (aliases removidos na fase B, AC21): nenhum módulo os usa, mesmo que alguém os redefina
const REMOVED_ALIASES = new Set([
  '--color-background',
  '--color-surface',
  '--color-on-primary',
  '--color-danger',
  '--color-success',
  '--color-disabled',
]);

const ALLOWED_MEDIA_WIDTHS = new Set([768, 767.98, 1024, 1023.98, 1200, 1199.98]);

// Nomes de cor do CSS, menos transparent e currentColor
const NAMED_COLORS = new Set(
  (
    'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood ' +
    'cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod ' +
    'darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon ' +
    'darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray ' +
    'dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green ' +
    'greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon ' +
    'lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon ' +
    'lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen ' +
    'magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue ' +
    'mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy ' +
    'oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred ' +
    'papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown ' +
    'salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen ' +
    'steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen'
  ).split(' '),
);

function stripComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

function definedTokens(css: string): Set<string> {
  return new Set([...stripComments(css).matchAll(/(--[a-z0-9-]+)\s*:/gi)].map((match) => match[1]));
}

// Valores de declarações (sem url(), strings e a propriedade font-family/src, que citam nomes de fonte)
function declarationValues(css: string): string[] {
  const values: string[] = [];
  for (const match of stripComments(css).matchAll(/(?:^|[;{}])\s*([a-z-]+)\s*:\s*([^;{}]+)/gi)) {
    const property = match[1].toLowerCase();
    if (property === 'font-family' || property === 'src' || property === 'font' || property === 'content') continue;
    values.push(
      match[2]
        .replace(/url\([^)]*\)/gi, '')
        .replace(/(['"]).*?\1/g, '')
        .trim(),
    );
  }
  return values;
}

function findViolations(css: string, tokens: ReadonlySet<string>): string[] {
  const violations: string[] = [];
  const clean = stripComments(css);
  const local = definedTokens(clean);

  if (/#[0-9a-f]{3,8}\b/i.test(clean.replace(/url\([^)]*\)/gi, ''))) violations.push('cor hexadecimal');
  if (/\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix|light-dark)\(/i.test(clean)) violations.push('função de cor');
  for (const value of declarationValues(clean)) {
    const words = value.replace(/var\([^)]*\)/gi, '').match(/[a-z]+/gi) ?? [];
    for (const word of words) {
      if (NAMED_COLORS.has(word.toLowerCase())) violations.push(`cor nomeada: ${word}`);
    }
  }
  // overflow-wrap: anywhere reduz o min-content e espreme colunas (ctx-stack § WEB-007); break-all quebra letra a letra
  if (/(?:^|[;{}])\s*overflow-wrap\s*:\s*anywhere/i.test(clean)) violations.push('overflow-wrap: anywhere');
  if (/(?:^|[;{}])\s*word-break\s*:\s*break-all/i.test(clean)) violations.push('word-break: break-all');
  for (const match of clean.matchAll(/(?:^|[;{}])\s*(font-weight|letter-spacing)\s*:\s*([^;{}]+)/gi)) {
    if (!/var\(/.test(match[2])) violations.push(`${match[1]} solto: ${match[2].trim()}`);
  }
  for (const match of clean.matchAll(/var\(\s*(--[a-z0-9-]+)/gi)) {
    const name = match[1];
    if (name.startsWith('--palette-')) violations.push(`primitivo: ${name}`);
    else if (REMOVED_ALIASES.has(name)) violations.push(`alias removido: ${name}`);
    else if (!tokens.has(name) && !local.has(name)) violations.push(`var indefinida: ${name}`);
  }
  for (const media of clean.matchAll(/@media([^{]*)\{/gi)) {
    for (const width of media[1].matchAll(/(?:min|max)-width\s*:\s*([\d.]+)\s*([a-z%]*)/gi)) {
      const amount = Number(width[1]);
      if (width[2].toLowerCase() !== 'px' || !ALLOWED_MEDIA_WIDTHS.has(amount)) {
        violations.push(`@media largura: ${width[0]}`);
      }
    }
    if (/\bwidth\s*[<>]=?/i.test(media[1])) violations.push(`@media largura (faixa): ${media[1].trim()}`);
  }
  return violations;
}

const tokenNames = definedTokens(readFileSync('src/shared/theme/tokens.css', 'utf8'));

describe('guarda dos estilos', () => {
  it('encontra os módulos CSS do app', () => {
    expect(MODULE_FILES.length).toBeGreaterThan(20);
    expect(MODULE_FILES).toContain('/src/shared/components/Button/Button.module.css');
  });

  it.each(GUARDED_FILES)('%s não tem cor solta, primitivo, var indefinida nem breakpoint fora da lista', (file) => {
    const css = readFileSync(file.slice(1), 'utf8');

    expect(findViolations(css, tokenNames)).toEqual([]);
  });

  describe('a própria guarda reprova amostras ruins', () => {
    const bad: [string, string][] = [
      ['hex', '.a { color: #fff; }'],
      ['hex longo', '.a { background: #1f6f5c; }'],
      ['rgb(', '.a { color: rgb(0 0 0); }'],
      ['rgba(', '.a { color: rgba(0, 0, 0, 0.4); }'],
      ['hsl(', '.a { color: hsl(10 10% 10%); }'],
      ['hsla(', '.a { color: hsla(10, 10%, 10%, 0.5); }'],
      ['light-dark(', '.a { color: light-dark(#fff, #000); }'],
      ['cor nomeada', '.a { color: red; }'],
      ['cor nomeada em borda', '.a { border: 1px solid white; }'],
      ['primitivo', '.a { color: var(--palette-green-600); }'],
      ['overflow-wrap anywhere', '.a { overflow-wrap: anywhere; }'],
      ['overflow-wrap anywhere sem espaço', '.a{color:var(--color-text);overflow-wrap:anywhere}'],
      ['word-break break-all', '.a { word-break: break-all; }'],
      ['alias --color-background', '.a { background: var(--color-background); }'],
      ['alias --color-surface', '.a { background: var(--color-surface); }'],
      ['alias --color-on-primary', '.a { color: var(--color-on-primary); }'],
      ['alias --color-danger', '.a { color: var(--color-danger); }'],
      ['alias --color-success', '.a { color: var(--color-success); }'],
      ['alias --color-disabled', '.a { color: var(--color-disabled); }'],
      ['alias mesmo definido no próprio arquivo', '.a { --color-surface: var(--color-bg-surface); background: var(--color-surface); }'],
      ['var indefinida', '.a { color: var(--color-nao-existe); }'],
      ['media 900', '@media (min-width: 900px) { .a { color: var(--color-text); } }'],
      ['media em em', '@media (min-width: 48em) { .a { color: var(--color-text); } }'],
      ['font-weight solto', '.a { font-weight: 600; }'],
      ['letter-spacing solto', '.a { letter-spacing: 0.04em; }'],
      ['media max 800', '@media (max-width: 800px) { .a { color: var(--color-text); } }'],
    ];

    it.each(bad)('%s', (_label, css) => {
      expect(findViolations(css, tokenNames).length).toBeGreaterThan(0);
    });

    it('aceita overflow-wrap: break-word e word-break: normal', () => {
      expect(findViolations('.a { overflow-wrap: break-word; word-break: normal; }', tokenNames)).toEqual([]);
    });

    it('aceita transparent, currentColor, var local e os breakpoints da lista', () => {
      const good = `
        .a { font-weight: var(--font-weight-semibold); letter-spacing: var(--tracking-label); --local: 4px; color: currentColor; background: transparent; padding: var(--local); border-color: var(--color-border); }
        @media (min-width: 768px) and (max-width: 1199.98px) { .a { color: var(--color-text); } }
        @media (min-width: 1024px) { .a { color: var(--color-text); } }
        @media (max-width: 767.98px) { .a { color: var(--color-text); } }
        @media (prefers-reduced-motion: reduce) { .a { transition: none; } }
      `;

      expect(findViolations(good, tokenNames)).toEqual([]);
    });
  });

  it('o leitor de blocos do tokens.css vê o bloco claro e nenhum seletor de tema escuro (WC-014)', () => {
    const selectors = parseTokenBlocks(readFileSync('src/shared/theme/tokens.css', 'utf8')).map((block) => block.selector);

    expect(selectors[0]).toBe(':root');
    expect(selectors.filter((selector) => selector.includes('data-theme'))).toEqual([]);
  });
});

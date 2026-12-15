import { readFileSync } from 'node:fs';

import { parseTokenBlocks } from '../../support/contrast';

// WC-014: o site sai só no tema claro. Nada de seletor de tema escuro, de prefers-color-scheme nem do script de
// tema no index.html; o tokens.css tem um único bloco :root com cores. Uma task de modo escuro troca este teste.
const CSS_FILES = Object.keys(import.meta.glob('/src/**/*.css')).sort();
const tokensCss = readFileSync('src/shared/theme/tokens.css', 'utf8');
const html = readFileSync('index.html', 'utf8');

function stripComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

describe('só tema claro (WC-014)', () => {
  it('encontra os CSS do app (módulos e tema)', () => {
    expect(CSS_FILES).toContain('/src/shared/theme/tokens.css');
    expect(CSS_FILES).toContain('/src/shared/theme/global.css');
    expect(CSS_FILES.length).toBeGreaterThan(20);
  });

  it.each(CSS_FILES)('%s não tem data-theme nem prefers-color-scheme', (file) => {
    const css = stripComments(readFileSync(file.slice(1), 'utf8'));

    expect(css).not.toMatch(/data-theme/);
    expect(css).not.toMatch(/prefers-color-scheme/);
  });

  it('tokens.css tem um único bloco com cores, o :root claro com color-scheme: light', () => {
    const colorBlocks = parseTokenBlocks(tokensCss).filter((block) =>
      [...block.declarations.keys()].some((name) => name.startsWith('--color-')),
    );

    expect(colorBlocks).toHaveLength(1);
    expect(colorBlocks[0].selector).toBe(':root');
    expect(stripComments(tokensCss)).toMatch(/:root\s*\{[^}]*color-scheme:\s*light;/);
  });

  it('index.html não tem o script de tema e declara color-scheme light', () => {
    expect(html).not.toContain('theme-init');
    expect(html).not.toContain('data-theme');
    expect(html).not.toContain('petapp.theme');
    expect(html).toContain('<meta name="color-scheme" content="light" />');
  });

  it('o viewport cobre a área segura do aparelho (env(safe-area-inset-*) da barra de abas)', () => {
    expect(html).toMatch(/<meta name="viewport" content="[^"]*viewport-fit=cover[^"]*"/);
  });
});

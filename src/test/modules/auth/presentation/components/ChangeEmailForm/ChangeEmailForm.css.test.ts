import { readFileSync } from 'node:fs';

// O jsdom não aplica CSS: a ordem mobile-first da troca de e-mail é lida dos arquivos
function read(path: string) {
  const css = readFileSync(path, 'utf8');
  return {
    css,
    base: css.split('@media')[0],
    media: (width: number) => new RegExp(`@media \\(min-width: ${width}px\\) \\{([\\s\\S]*?)\\n\\}`).exec(css)?.[1] ?? '',
    mediaWidths: [...css.matchAll(/@media \(min-width: (\d+)px\)/g)].map((match) => Number(match[1])),
  };
}

const form = read('src/modules/auth/presentation/components/ChangeEmailForm/ChangeEmailForm.module.css');
const codePage = read('src/modules/auth/presentation/pages/ChangeEmailCodePage/ChangeEmailCodePage.module.css');

describe('alterar e-mail: CSS celular primeiro (WC-010)', () => {
  it('passo 1 abaixo de 768: uma coluna na largura toda e o botao na largura toda (coluna que estica o filho)', () => {
    expect(form.base).toMatch(/\.form \{[^}]*flex-direction: column;[^}]*width: 100%;[^}]*min-width: 0;/);
    expect(form.base).toMatch(/\.actions \{[^}]*flex-direction: column;/);
    expect(form.base).not.toMatch(/align-items|max-width/);
    expect(form.base).toMatch(/\.current \{[^}]*overflow-wrap: break-word;/);
  });

  it('passo 1: so o @media 768 muda o botao (linha) e limita a coluna, sem centralizar', () => {
    expect(form.mediaWidths).toEqual([768]);
    expect(form.media(768)).toMatch(/\.actions \{\s*flex-direction: row;\s*\}/);
    expect(form.media(768)).toMatch(/\.form \{\s*max-width: var\(--pet-form-max-width\);\s*\}/);
    expect(form.css).not.toMatch(/margin-inline: auto/);
  });

  it('codigo: coluna na largura toda abaixo de 768 (as 6 caixas cabem a 320 px), 440 px a partir de 768', () => {
    expect(codePage.base).toMatch(/\.content \{[^}]*width: 100%;[^}]*min-width: 0;/);
    expect(codePage.base).not.toMatch(/max-width/);
    expect(codePage.base).toMatch(/\.lead \{[^}]*overflow-wrap: break-word;/);
    expect(codePage.mediaWidths).toEqual([768]);
    expect(codePage.media(768)).toMatch(/\.content \{\s*max-width: var\(--form-max-width\);\s*\}/);
  });

  it('nada fixo sob a barra de abas e nenhuma largura em px', () => {
    for (const { css } of [form, codePage]) {
      expect(css).not.toMatch(/position:\s*(?:fixed|sticky)/);
      expect(css).not.toMatch(/(?:^|[\s:])(?:width|min-width|max-width):\s*\d+px/m);
    }
  });
});

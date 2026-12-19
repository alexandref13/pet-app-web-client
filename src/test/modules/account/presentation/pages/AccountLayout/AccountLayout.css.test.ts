import { readFileSync } from 'node:fs';

// O jsdom não aplica CSS: a ordem mobile-first da conta é lida dos arquivos
function read(path: string) {
  const css = readFileSync(path, 'utf8');
  return {
    css,
    base: css.split('@media')[0],
    media: (width: number) => new RegExp(`@media \\(min-width: ${width}px\\) \\{([\\s\\S]*?)\\n\\}`).exec(css)?.[1] ?? '',
  };
}

const layout = read('src/modules/account/presentation/pages/AccountLayout/AccountLayout.module.css');
const page = read('src/modules/account/presentation/pages/AccountPage/AccountPage.module.css');
const form = read('src/modules/account/presentation/components/form.module.css');
// Campos do endereço e caixa "Usar como padrão" ficam em shared desde a WC-011 (compartilhados com o cadastro)
const address = read('src/shared/components/AddressFields/AddressFields.module.css');
const checkbox = read('src/shared/components/CheckboxField/CheckboxField.module.css');

describe('conta: CSS celular primeiro (WC-009)', () => {
  it('abaixo de 1024 sem coluna lateral (display: none) e sem grade; "Voltar para Conta" com alvo de 44 px', () => {
    expect(layout.base).toMatch(/\.aside \{\s*display: none;\s*\}/);
    expect(layout.base).not.toMatch(/grid-template-columns/);
    expect(layout.base).toMatch(/\.backLink \{[^}]*min-height: var\(--touch-target\);/);
  });

  it('1024: duas colunas (menu de 280 px + conteudo), menu visivel e o "Voltar" escondido', () => {
    const wide = layout.media(1024);
    expect(wide).toMatch(
      /\.layout \{[^}]*display: grid;[^}]*grid-template-columns: calc\(var\(--account-aside-width\) \+ var\(--space-8\)\) minmax\(0, 1fr\);/,
    );
    expect(wide).toMatch(/\.aside \{[^}]*display: flex;/);
    expect(wide).toMatch(/\.back \{\s*display: none;\s*\}/);
    expect(layout.media(768)).not.toMatch(/\.aside|grid-template-columns/);
  });

  it('pagina Conta: lista de acoes e Sair so abaixo de 1024 (o menu lateral os substitui)', () => {
    expect(page.base).not.toMatch(/\.phoneOnly \{[^}]*display: none/);
    expect(page.media(1024)).toMatch(/\.phoneOnly \{\s*display: none;\s*\}/);
    expect(page.base).toMatch(/\.action \{[^}]*min-height: var\(--touch-target\);/);
    expect(page.base).toMatch(/\.verifyLink \{[^}]*min-height: var\(--touch-target\);/);
  });

  it('formularios: uma coluna e acoes empilhadas no fluxo (nunca fixas sob a barra de abas); 2 colunas so a partir de 768', () => {
    expect(form.base).toMatch(/\.actions \{[^}]*flex-direction: column;/);
    expect(address.base).toMatch(/\.grid \{[^}]*grid-template-columns: minmax\(0, 1fr\);/);
    expect(address.media(768)).toMatch(/\.grid \{[^}]*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);
    expect(checkbox.base).toMatch(/\.checkbox \{[^}]*min-height: var\(--touch-target\);/);
    for (const { css } of [layout, page, form, address, checkbox]) expect(css).not.toMatch(/position:\s*(?:fixed|sticky)/);
  });

  it('768: formularios com largura maxima e alinhados ao inicio da coluna, como o h1 (sem centralizar)', () => {
    expect(form.media(768)).toMatch(/\.form \{[^}]*max-width: var\(--pet-form-max-width\);/);
    expect(form.css).not.toMatch(/margin-inline: auto/);
  });
});

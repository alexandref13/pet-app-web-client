import { readFileSync } from 'node:fs';

// O jsdom não aplica CSS: o layout do endereço do cadastro (WC-011) é lido dos arquivos
const register = readFileSync('src/modules/auth/presentation/components/RegisterForm/RegisterForm.module.css', 'utf8');
const fields = readFileSync('src/shared/components/AddressFields/AddressFields.module.css', 'utf8');
const fieldsBase = fields.split('@media')[0];
const media = (css: string, width: number) =>
  new RegExp(`@media \\(min-width: ${width}px\\) \\{([\\s\\S]*?)\\n\\}`).exec(css)?.[1] ?? '';

describe('cadastro: endereco celular primeiro (WC-011)', () => {
  it('fieldset sem moldura e sem largura minima de conteudo (min-content passaria de 320 px)', () => {
    expect(register).toMatch(/\.address \{[^}]*min-inline-size: 0;[^}]*padding: 0;[^}]*border: 0;/);
  });

  it('celular: uma coluna que encolhe (minmax(0, 1fr)); 768: os campos curtos em duas colunas', () => {
    expect(fieldsBase).toMatch(/\.grid \{[^}]*grid-template-columns: minmax\(0, 1fr\);/);
    expect(fieldsBase).not.toMatch(/repeat\(2/);
    expect(media(fields, 768)).toMatch(/\.grid \{[^}]*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);
    expect(media(fields, 768)).toMatch(/\.wide \{[^}]*grid-column: 1 \/ -1;/);
  });

  it('sem largura fixa em px nos campos', () => {
    for (const css of [register, fields]) expect(css).not.toMatch(/^\s+(?:min-|max-)?width: \d+px/m);
  });
});

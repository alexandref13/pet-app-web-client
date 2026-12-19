import { readFileSync } from 'node:fs';

// O jsdom não aplica CSS: a ordem mobile-first do formulário é lida do arquivo
describe('PetForm.module.css (celular primeiro)', () => {
  const css = readFileSync('src/modules/pets/presentation/components/PetForm/PetForm.module.css', 'utf8');
  const base = css.split('@media')[0];
  const media = (width: number) => new RegExp(`@media \\(min-width: ${width}px\\) \\{([\\s\\S]*?)\\n\\}`).exec(css)?.[1] ?? '';

  it('celular: uma coluna, Salvar/Cancelar empilhados e no fluxo (nunca fixos sob a barra de abas)', () => {
    expect(base).toMatch(/\.row \{[^}]*grid-template-columns: minmax\(0, 1fr\);/);
    expect(base).toMatch(/\.actions \{[^}]*flex-direction: column;/);
    expect(css).not.toMatch(/position:\s*(?:fixed|sticky)/);
    expect(base).not.toMatch(/max-width/);
  });

  it('768: centralizado com largura maxima e acoes na linha; 1024: Nome e Raca lado a lado', () => {
    expect(media(768)).toMatch(/\.form \{[^}]*max-width: var\(--pet-form-max-width\);[^}]*margin-inline: auto;/);
    expect(media(768)).toMatch(/\.actions \{[^}]*flex-direction: row;/);
    expect(media(1024)).toMatch(/\.row \{[^}]*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);
  });
});

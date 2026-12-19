import { readFileSync } from 'node:fs';

// jsdom não aplica CSS: as regras de layout da Agenda e do detalhe (mobile-first) são conferidas no próprio CSS
const read = (path: string) => readFileSync(`src/modules/appointments/presentation/${path}`, 'utf8');
const split = (css: string, width: number) => {
  const marker = `@media (min-width: ${width}px)`;
  const index = css.indexOf(marker);
  return index === -1 ? ([css, ''] as const) : ([css.slice(0, index), css.slice(index)] as const);
};
const tokens = readFileSync('src/shared/theme/tokens.css', 'utf8');

describe('Agenda: layout por largura', () => {
  it('lista: uma coluna em toda largura, ate 720 px, sem @media de colunas', () => {
    const css = read('pages/AgendaPage/AgendaPage.module.css');

    expect(css).toMatch(/\.column \{[^}]*max-width: var\(--agenda-list-max-width\);[^}]*min-width: 0;/);
    expect(css).toMatch(/\.list \{[^}]*flex-direction: column;/);
    expect(css).not.toContain('grid-template-columns');
    expect(tokens).toMatch(/--agenda-list-max-width:\s*720px/);
  });

  it('cartao a 320: bloco de data fixo, corpo que encolhe e quebra (o selo desce para baixo do texto)', () => {
    const css = read('components/AppointmentCard/AppointmentCard.module.css');

    expect(css).toMatch(/\.date \{[^}]*flex: none;[^}]*width: var\(--date-block-width\);/);
    expect(css).toMatch(/\.body \{[^}]*flex: 1;[^}]*flex-wrap: wrap;[^}]*min-width: 0;/);
    expect(css).toMatch(/\.text \{[^}]*flex: 1 1 auto;[^}]*min-width: 0;/);
    expect(css).toMatch(/\.title \{[^}]*overflow-wrap: break-word;/);
    expect(css).toMatch(/\.badge \{[^}]*max-width: 100%;/);
    // Link esticado: o cartão inteiro é o alvo
    expect(css).toMatch(/\.card \{[^}]*position: relative;/);
    expect(css).toMatch(/\.link::after \{[^}]*position: absolute;[^}]*inset: 0;/);
    expect(tokens).toMatch(/--date-block-width:\s*52px/);
  });

  it('"Mostrar mais" na largura toda abaixo de 768', () => {
    const [base, md] = split(read('pages/AgendaPage/AgendaPage.module.css'), 768);

    expect(base).toMatch(/\.loadMore \{[^}]*flex-direction: column;/);
    expect(md).toMatch(/\.loadMore \{[^}]*align-items: flex-start;/);
  });

  it('detalhe: uma coluna (Cancelar na largura toda depois das linhas); ≥ 1024 conteudo + coluna de 320 px', () => {
    const [base, lg] = split(read('pages/AppointmentDetailPage/AppointmentDetailPage.module.css'), 1024);

    expect(base).toMatch(/\.layout \{[^}]*grid-template-columns: minmax\(0, 1fr\);/);
    expect(base).toMatch(/\.aside \{[^}]*align-items: stretch;/);
    expect(base).not.toContain('position: sticky');
    expect(lg).toMatch(/\.layout \{[^}]*grid-template-columns: minmax\(0, 1fr\) var\(--appointment-aside-width\);/);
    expect(tokens).toMatch(/--appointment-aside-width:\s*320px/);
  });

  it('detalhe: o selo fica logo depois do h1 (nunca no fim da linha, acima da coluna lateral ≥ 1024)', () => {
    const page = readFileSync('src/shared/components/Page/Page.module.css', 'utf8');
    const detail = read('pages/AppointmentDetailPage/AppointmentDetailPage.tsx');

    expect(detail).toContain('actionsPlacement="start"');
    expect(page).toMatch(/\.header \{[^}]*justify-content: space-between;/);
    expect(page).toMatch(/\.headerStart \{[^}]*justify-content: flex-start;/);
    // .headerStart vem depois de .header (mesma especificidade: o último vence) e nenhum @media o desfaz
    expect(page.indexOf('.headerStart {')).toBeGreaterThan(page.indexOf('.header {'));
    expect(page.match(/\.headerStart/g)).toHaveLength(1);
  });

  it('observacao mantem as quebras de linha e quebra palavras longas; link da loja com alvo de 44 px', () => {
    const css = read('components/AppointmentInfoList/AppointmentInfoList.module.css');

    expect(css).toMatch(/\.value \{[^}]*overflow-wrap: break-word;/);
    expect(css).toMatch(/\.note \{[^}]*white-space: pre-line;/);
    expect(css).toMatch(/\.link \{[^}]*min-height: var\(--touch-target\);/);
  });

  it('folha de cancelar: botoes empilhados abaixo de 768, em linha (ordem do DOM) a partir de 768', () => {
    const [base, md] = split(read('components/CancelAppointmentDialog/CancelAppointmentDialog.module.css'), 768);

    expect(base).toMatch(/\.actions \{[^}]*flex-direction: column;[^}]*align-items: stretch;/);
    expect(md).toMatch(/\.actions \{[^}]*flex-direction: row;/);
    expect(md).not.toContain('row-reverse');
  });
});

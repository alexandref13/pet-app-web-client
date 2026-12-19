import { readFileSync } from 'node:fs';

// jsdom não aplica CSS: as regras de layout do fluxo (mobile-first) são conferidas no próprio CSS
const read = (path: string) => readFileSync(`src/modules/appointments/presentation/${path}`, 'utf8');
const split = (css: string, width: number) => {
  const marker = `@media (min-width: ${width}px)`;
  const index = css.indexOf(marker);
  return [css.slice(0, index), css.slice(index)] as const;
};

describe('BookingPage: layout por largura', () => {
  it('base (320): uma coluna; ≥ 1024: conteudo + resumo de 380 px', () => {
    const [base, lg] = split(read('pages/BookingPage/BookingPage.module.css'), 1024);

    expect(base).toMatch(/\.layout \{[^}]*grid-template-columns: minmax\(0, 1fr\);/);
    expect(lg).toMatch(/\.layout \{[^}]*grid-template-columns: minmax\(0, 1fr\) var\(--booking-aside-width\);/);
    expect(readFileSync('src/shared/theme/tokens.css', 'utf8')).toMatch(/--booking-aside-width:\s*380px/);
  });

  it('barra do topo: sticky no celular e some a partir de 768', () => {
    const [base, md] = split(read('components/BookingTopBar/BookingTopBar.module.css'), 768);

    expect(base).toMatch(/\.bar \{[^}]*position: sticky;[^}]*top: 0;/);
    expect(base).toMatch(/\.iconButton \{[^}]*width: var\(--touch-target\);[^}]*height: var\(--touch-target\);/);
    expect(md).toMatch(/\.bar \{\s*display: none;/);
  });

  it('resumo: fora abaixo de 1024, preso ao lado a partir de 1024', () => {
    const [base, lg] = split(read('components/BookingSummary/BookingSummary.module.css'), 1024);

    expect(base).toMatch(/\.aside \{\s*display: none;/);
    expect(lg).toMatch(/\.aside \{[^}]*position: sticky;[^}]*display: flex;/);
  });

  it('cartoes de pet/profissional em grade auto-fill (1 coluna a 320), sem @media', () => {
    const css = read('components/PetStep/PetStep.module.css');

    expect(css).toMatch(/grid-template-columns: repeat\(auto-fill, minmax\(min\(100%, var\(--pick-card-min-width\)\), 1fr\)\)/);
    expect(css.replace(/\/\*[\s\S]*?\*\//g, '')).not.toContain('@media');
  });

  it('passo curto: screen e page crescem ate o fim do main e a barra de acao desce ao pe (margin-top auto)', () => {
    const [base] = split(read('pages/BookingPage/BookingPage.module.css'), 768);
    const layout = readFileSync('src/navigation/SiteLayout/SiteLayout.module.css', 'utf8');
    const bar = readFileSync('src/shared/components/ActionBar/ActionBar.module.css', 'utf8');

    expect(layout).toMatch(/\.focused > \.main \{\s*display: flex;\s*flex-direction: column;/);
    expect(layout).toMatch(/\.main \{[^}]*flex: 1;/);
    expect(base).toMatch(/\.screen \{[^}]*flex: 1;/);
    expect(base).toMatch(/\.page \{[^}]*flex: 1;/);
    expect(bar).toMatch(/\.bar \{[^}]*position: sticky;[^}]*bottom: 0;[^}]*margin-top: auto;/);
  });

  it('passo 3 (WC-017): base em uma coluna sem largura fixa; acoes do erro empilhadas na largura toda ate 768', () => {
    const step = read('components/ConfirmStep/ConfirmStep.module.css');
    const card = read('components/ConfirmSummaryCard/ConfirmSummaryCard.module.css');
    const [errorBase, errorMd] = split(read('components/BookingErrorBlock/BookingErrorBlock.module.css'), 768);

    expect(step).toMatch(/\.step \{[^}]*flex-direction: column;[^}]*min-width: 0;/);
    expect(`${step}${card}`).not.toMatch(/(?<!-)width: \d+px/);
    expect(card).toMatch(/\.change \{[^}]*min-height: var\(--touch-target\);/);
    expect(errorBase).toMatch(/\.actions > \* \{\s*width: 100%;/);
    expect(errorMd).toMatch(/\.actions \{[^}]*flex-direction: row;/);
  });

  it('barra de acao do passo 3 some a partir de 1024 (o envio fica na coluna)', () => {
    const [, lg] = split(readFileSync('src/shared/components/ActionBar/ActionBar.module.css', 'utf8'), 1024);

    expect(lg).toMatch(/\.hideFromDesktop \{\s*display: none;/);
    expect(readFileSync('src/shared/components/ActionBar/ActionBar.module.css', 'utf8')).toMatch(
      /padding-bottom: calc\(var\(--space-3\) \+ env\(safe-area-inset-bottom\)\);/,
    );
  });

  it('confirmado (WC-017): coluna central de ate 480 px (largura toda a 320) e botoes na largura toda', () => {
    const css = read('pages/BookingConfirmedPage/BookingConfirmedPage.module.css');

    expect(css).toMatch(/\.column \{[^}]*width: 100%;[^}]*max-width: var\(--confirmed-max-width\);[^}]*margin-inline: auto;/);
    expect(readFileSync('src/shared/theme/tokens.css', 'utf8')).toMatch(/--confirmed-max-width:\s*480px/);
    expect(css).toMatch(/\.actions > \* \{\s*width: 100%;/);
    expect(css).toMatch(/\.card \{[^}]*width: 100%;/);
  });
});

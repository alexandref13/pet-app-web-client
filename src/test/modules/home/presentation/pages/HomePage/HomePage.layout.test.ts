import { readFileSync } from 'node:fs';

// jsdom não aplica CSS: as regras de layout do Início (mobile-first, sem rolagem lateral a 320 px) são conferidas no
// próprio CSS
const read = (path: string) => readFileSync(`src/modules/home/presentation/${path}`, 'utf8');
const split = (css: string, width: number) => {
  const marker = `@media (min-width: ${width}px)`;
  const index = css.indexOf(marker);
  return index === -1 ? ([css, ''] as const) : ([css.slice(0, index), css.slice(index)] as const);
};
const tokens = readFileSync('src/shared/theme/tokens.css', 'utf8');

describe('Início: layout por largura', () => {
  it('base (celular): uma coluna na ordem do DOM; cartões lado a lado só a partir de 768', () => {
    const [base, md] = split(read('pages/HomePage/HomePage.module.css'), 768);

    expect(base).toMatch(/\.body \{[^}]*flex-direction: column;[^}]*min-width: 0;/);
    expect(base).toMatch(/\.cards \{[^}]*grid-template-columns: minmax\(0, 1fr\);/);
    expect(base).not.toMatch(/repeat\(2/);
    expect(md).toMatch(/\.cards \{[^}]*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);
  });

  it('todo filho de flex/grid encolhe (min-width: 0): a vitrine não alarga a página', () => {
    const page = read('pages/HomePage/HomePage.module.css');

    expect(page).toMatch(/\.body > \* \{\s*min-width: 0;/);
    expect(page).toMatch(/\.cards > \* \{\s*min-width: 0;/);
    expect(page).toMatch(/\.hero > \* \{\s*min-width: 0;/);
    for (const component of ['NextAppointmentCard', 'PetsSummaryCard', 'HomeShortcuts', 'StoreShowcase']) {
      expect(read(`components/${component}/${component}.module.css`)).toMatch(/\.section \{[^}]*min-width: 0;/);
    }
  });

  it('atalhos: 2 colunas no celular, 4 a partir de 768; alvo ≥ 44 px', () => {
    const [base, md] = split(read('components/HomeShortcuts/HomeShortcuts.module.css'), 768);

    expect(base).toMatch(/\.grid \{[^}]*grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);
    expect(md).toMatch(/\.grid \{[^}]*grid-template-columns: repeat\(4, minmax\(0, 1fr\)\);/);
    expect(base).toMatch(/\.link \{[^}]*min-height: var\(--touch-target\);/);
    expect(base).toMatch(/\.tile \{[^}]*width: var\(--icon-tile-size\);/);
  });

  it('vitrine: fileira que rola dentro da própria lista, com encaixe, cartões de até 280 px', () => {
    const css = read('components/StoreShowcase/StoreShowcase.module.css');

    expect(css).toMatch(
      /\.row \{[^}]*display: flex;[^}]*min-width: 0;[^}]*overflow-x: auto;[^}]*overscroll-behavior-x: contain;[^}]*scroll-snap-type: x mandatory;/,
    );
    expect(css).toMatch(/\.item \{[^}]*flex: 0 0 min\(80%, var\(--showcase-card-width\)\);[^}]*min-width: 0;/);
    expect(css).not.toMatch(/margin[^;]*: calc\(-/);
    expect(tokens).toMatch(/--showcase-card-width:\s*280px/);
  });

  it('links de seção ("Gerenciar", "Ver todos") com alvo de 44 px', () => {
    expect(read('components/SectionHeading/SectionHeading.module.css')).toMatch(
      /\.link \{[^}]*min-height: var\(--touch-target\);/,
    );
  });

  it('linha do título com a altura do link mesmo sem link: os h2 lado a lado (≥ 768) ficam alinhados', () => {
    const css = read('components/SectionHeading/SectionHeading.module.css');

    expect(css).toMatch(/\.heading \{[^}]*align-items: center;[^}]*min-height: var\(--touch-target\);/);
    expect(css).not.toMatch(/@media/);
  });
});

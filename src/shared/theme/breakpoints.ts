// Faixas do layout (px CSS): < md = estreita (gaveta), md…lg-1 = média (trilho), ≥ lg = larga (menu aberto).
// O CSS repete estes números como literais nos @media (com comentário); o teste breakpoints.test amarra os dois.
export const BREAKPOINTS = { md: 768, lg: 1200 } as const;

// Frações .98 evitam a lacuna entre max-width e min-width com zoom fracionado
export const NARROW_QUERY = '(max-width: 767.98px)';
export const WIDE_QUERY = '(min-width: 1200px)';

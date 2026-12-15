// Cortes do layout (px CSS), mobile-first: < md celular (barra de abas), md tablet (links no cabeçalho e rodapé),
// lg desktop (busca no cabeçalho, escala de títulos maior), xl o conteúdo para de crescer.
// O CSS repete estes números como literais nos @media (com comentário); o teste fonts.test amarra os dois.
export const BREAKPOINTS = { md: 768, lg: 1024, xl: 1200 } as const;

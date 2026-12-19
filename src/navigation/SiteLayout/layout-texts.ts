// Textos da casca do site (cabeçalho, abas e rodapé); os de "Sair" ficam em shared/helpers/sign-out-copy.ts
export const SKIP_LINK_LABEL = 'Pular para o conteúdo';
export const HEADER_NAV_LABEL = 'Menu principal';
export const TAB_BAR_LABEL = 'Abas';
// Busca do cabeçalho (≥ 1024): só por nome de loja (a API não busca serviço entre lojas)
export const SEARCH_LABEL = 'Buscar pet shop';
export const SEARCH_SUBMIT_LABEL = 'Buscar';
export const FOOTER_NAV_LABEL = 'Rodapé';
export const FOOTER_ACCOUNT_TITLE = 'Sua conta';
export const FOOTER_TAGLINE = 'Banho e tosa nos melhores pet shops perto de você, sem ligação e sem fila.';
export const SIGN_IN_LABEL = 'Entrar';

export function copyrightText(year: number): string {
  return `© ${year} Pet App`;
}

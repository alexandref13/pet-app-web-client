import { matchPath, type Location } from 'react-router';

import { paths } from './paths';

// Página de origem levada a Entrar/Criar conta (WC-016): só no estado de navegação, nunca na URL
export type ReturnPathState = { from?: string };

// Páginas para onde se pode voltar depois de entrar (as do SiteLayout). Rotas de auth, /confirmar-email e caminhos
// desconhecidos ficam de fora. Perfil da loja e agendamento (WC-004) voltam com a busca (?servico=). "/pets/novo"
// casa também com ":petId" (e "/conta/enderecos/novo" com ":addressId"): as duas são páginas válidas de volta. O
// código da troca de e-mail volta sem estado de navegação, então a própria página cai no passo 1 (/conta/email).
export const RETURNABLE_PATTERNS: readonly string[] = [
  paths.home,
  paths.explore,
  paths.storeProfile,
  paths.booking,
  paths.agenda,
  paths.appointmentDetail,
  paths.bookingConfirmed,
  paths.pets,
  paths.petNew,
  paths.petDetail,
  paths.petEdit,
  paths.account,
  paths.accountProfile,
  paths.accountPassword,
  paths.accountEmail,
  paths.accountEmailCode,
  paths.accountAddresses,
  paths.accountAddressNew,
  paths.accountAddressEdit,
];

// Caminho + busca da página atual (o hash não vai)
export function toReturnPath(location: Pick<Location, 'pathname' | 'search'>): string {
  return `${location.pathname}${location.search}`;
}

// Valida um caminho de volta (nunca redirecionamento aberto): texto que começa com uma barra só, mesma origem e
// página da lista. Devolve o caminho normalizado ou null.
export function toSafeReturnPath(value: unknown): string | null {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
    return null;
  }
  let url: URL;
  try {
    url = new URL(value, window.location.origin);
  } catch {
    return null;
  }
  if (url.origin !== window.location.origin) return null;
  const isReturnable = RETURNABLE_PATTERNS.some((pattern) => matchPath({ path: pattern, end: true }, url.pathname));
  return isReturnable ? `${url.pathname}${url.search}` : null;
}

// Lê `from` do estado de navegação (location.state), validado
export function readReturnPath(state: unknown): string | null {
  if (typeof state !== 'object' || state === null) return null;
  return toSafeReturnPath((state as Record<string, unknown>).from);
}

// Estado a repassar entre Entrar ↔ Criar conta (vazio quando não há origem válida)
export function toReturnPathState(returnPath: string | null): ReturnPathState {
  return returnPath ? { from: returnPath } : {};
}

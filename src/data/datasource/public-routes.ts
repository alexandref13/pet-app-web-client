import { normalizePath } from './route-path';

// Rotas públicas do backend (espelho de ../backend/docs/api/auth.md; contratos em stores.md, services.md, products.md e
// images.md), chave "METHOD /path". Mesma lista do app mobile: o web-client fala com a mesma API como cliente.
const PUBLIC_ROUTES: ReadonlySet<string> = new Set([
  'POST /users',
  'POST /auth/login',
  'POST /auth/refresh',
  'POST /auth/logout',
  'POST /auth/email-verification/confirm',
  'POST /auth/email-verification/resend',
  'POST /auth/password-reset/request',
  'POST /auth/password-reset/verify',
  'POST /auth/password-reset/confirm',
  'GET /actuator/health',
  'GET /stores',
  'GET /products',
]);

// Rotas públicas com parâmetro de caminho (um único segmento)
const PUBLIC_ROUTE_PATTERNS: readonly RegExp[] = [
  /^GET \/products\/[^/]+$/,
  // Perfil da loja (API-017)
  /^GET \/stores\/[^/]+$/,
  /^GET \/stores\/[^/]+\/products$/,
  /^GET \/stores\/[^/]+\/services$/,
  // Disponibilidade (API-009) e profissionais do serviço (API-023)
  /^GET \/stores\/[^/]+\/services\/[^/]+\/availability$/,
  /^GET \/stores\/[^/]+\/services\/[^/]+\/professionals$/,
  /^GET \/images\/[^/]+$/,
];

// Comparação exata (sem prefixo): GET /users/x e POST /auth/loginx não são públicas
export function isPublicRoute(method: string | undefined, url: string | undefined): boolean {
  const key = `${(method ?? 'GET').toUpperCase()} ${normalizePath(url)}`;
  return PUBLIC_ROUTES.has(key) || PUBLIC_ROUTE_PATTERNS.some((pattern) => pattern.test(key));
}

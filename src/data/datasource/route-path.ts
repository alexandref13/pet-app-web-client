import { appConfig } from '@/app/config/app-config';

// Caminho normalizado da URL de uma requisição: sem prefixo da API, query, hash e barra final
export function normalizePath(url: string | undefined): string {
  let path = url ?? '';
  if (path.startsWith(appConfig.apiUrl)) path = path.slice(appConfig.apiUrl.length);
  path = path.split('#')[0].split('?')[0];
  if (!path.startsWith('/')) path = `/${path}`;
  return path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path;
}

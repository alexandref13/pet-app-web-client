import { isSameSearch, parsePageParam } from '@/shared/utils/search-params';

// Mesmo limite do backend para q (acima disso, 422)
export const MAX_SEARCH_LENGTH = 120;

const SEARCH_PARAM = 'busca';
const PAGE_PARAM = 'pagina';

export type ExploreUrlParams = {
  // 1-based (a API é 0-based)
  page: number;
  // Aparado, até MAX_SEARCH_LENGTH ('' = sem busca)
  term: string;
};

export type ParsedExploreParams = ExploreUrlParams & {
  // Query string canônica ("" ou "?…") desta busca/página; parâmetros desconhecidos ficam de fora
  canonicalSearch: string;
};

// "", "?busca=…", "?pagina=2" ou "?busca=…&pagina=2": busca omitida se vazia, pagina omitida na página 1
export function toExploreSearch({ page, term }: ExploreUrlParams): string {
  const params = new URLSearchParams();
  if (term !== '') params.set(SEARCH_PARAM, term);
  if (page > 1) params.set(PAGE_PARAM, String(page));
  const query = params.toString();
  return query === '' ? '' : `?${query}`;
}

// Normaliza a URL: nunca devolve valor que o backend recusaria (422)
export function parseExploreParams(params: URLSearchParams): ParsedExploreParams {
  const term = (params.get(SEARCH_PARAM) ?? '').trim().slice(0, MAX_SEARCH_LENGTH).trim();
  const page = parsePageParam(params.get(PAGE_PARAM));
  return { page, term, canonicalSearch: toExploreSearch({ page, term }) };
}

export { isSameSearch };

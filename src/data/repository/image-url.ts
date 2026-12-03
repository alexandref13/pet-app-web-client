import { appConfig } from '@/app/config/app-config';

// /images/<uuid> do backend (GET público, conteúdo imutável)
const BACKEND_IMAGE_PATH = /^\/images\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// O backend devolve image_url absoluta com o host que ele vê (em dev http://localhost:8080/images/<id>): para a página
// isso é outra origem, e o service worker só enxergaria uma resposta opaca (sem status: não dá para guardar só 200).
// Com a API na mesma origem (VITE_API_URL relativa, /api), a imagem passa pelo mesmo proxy da API e vira cacheável.
export function toImageUrl(url: string | null, apiUrl: string = appConfig.apiUrl): string | null {
  // Relativa à origem só com um único '/': '//host' é URL absoluta sem esquema (outra origem), então não reescreve
  if (url === null || !apiUrl.startsWith('/') || apiUrl.startsWith('//')) return url;
  try {
    const { protocol, pathname } = new URL(url);
    if (protocol !== 'http:' && protocol !== 'https:') return url;
    return BACKEND_IMAGE_PATH.test(pathname) ? `${apiUrl}${pathname}` : url;
  } catch {
    return url; // relativa ou inválida
  }
}

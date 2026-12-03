import { appConfig } from '@/app/config/app-config';
import { isPublicRoute } from '@/data/datasource/public-routes';

describe('isPublicRoute', () => {
  it.each([
    ['POST', '/users'],
    ['POST', '/auth/login'],
    ['POST', '/auth/refresh'],
    ['POST', '/auth/logout'],
    ['POST', '/auth/email-verification/confirm'],
    ['POST', '/auth/email-verification/resend'],
    ['POST', '/auth/password-reset/request'],
    ['POST', '/auth/password-reset/verify'],
    ['POST', '/auth/password-reset/confirm'],
    ['GET', '/actuator/health'],
    ['GET', '/products'],
    ['GET', '/products?q=ração&page=1'],
    ['GET', '/products/7e5d1b2a-0000-4000-8000-000000000001'],
    ['GET', `${appConfig.apiUrl}/products/abc/`],
    ['GET', '/images/7e5d1b2a-0000-4000-8000-000000000002'],
    ['GET', '/stores'],
    ['GET', '/stores?page=0'],
    ['GET', '/stores/7e5d1b2a-0000-4000-8000-000000000009/products'],
    ['GET', '/stores/abc/products?q=ração'],
    ['GET', '/stores/7e5d1b2a-0000-4000-8000-000000000009/services'],
    ['GET', '/stores/abc/services?page=0'],
    ['GET', '/stores/abc'],
    ['GET', '/stores/abc/services/s1/availability?from=2026-12-03'],
    ['GET', '/stores/abc/services/s1/professionals'],
  ])('deve tratar %s %s como publica', (method, url) => {
    expect(isPublicRoute(method, url)).toBe(true);
  });

  it.each([
    ['GET', '/users'],
    ['POST', '/me/pets'],
    ['GET', '/me'],
    ['POST', '/auth/loginx'],
    ['GET', '/auth/login'],
    ['GET', '/users/x'],
    ['GET', '/products/a/b'],
    ['POST', '/products'],
    ['GET', '/productsx'],
    ['DELETE', '/products/abc'],
    ['POST', '/products/abc'],
    ['POST', '/images'],
    ['DELETE', '/images/abc'],
    ['GET', '/images/a/b'],
    ['POST', '/stores'],
    ['GET', '/stores/abc/products/x'],
    ['POST', '/stores/abc/products'],
    ['POST', '/stores/abc/services'],
    ['GET', '/stores/abc/services/x'],
    ['GET', '/merchant/services'],
    ['GET', '/merchant/services/abc'],
    ['POST', '/merchant/services'],
    ['GET', '/merchant/products'],
    ['GET', '/merchant/products/abc'],
    ['POST', '/merchant/products'],
  ])('deve tratar %s %s como protegida', (method, url) => {
    expect(isPublicRoute(method, url)).toBe(false);
  });

  it('deve ignorar query string, barra final, metodo minusculo e url absoluta', () => {
    expect(isPublicRoute('post', '/auth/login?x=1')).toBe(true);
    expect(isPublicRoute('POST', '/auth/login/')).toBe(true);
    expect(isPublicRoute('POST', 'auth/login')).toBe(true);
    expect(isPublicRoute('POST', `${appConfig.apiUrl}/auth/login`)).toBe(true);
    expect(isPublicRoute(undefined, '/actuator/health')).toBe(true);
    expect(isPublicRoute(undefined, undefined)).toBe(false);
  });
});

import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';

import { httpClient } from '@/data/datasource/http-client';
import { registerSessionBridge } from '@/data/datasource/session-bridge';
import { authApiDatasource } from '@/modules/auth/data/datasource/auth-api-datasource';
import { tokenResponseDto } from '@/test/support/session';

describe('authApiDatasource.login', () => {
  const refreshSession = vi.fn();

  beforeEach(() => {
    registerSessionBridge({
      getAccessToken: () => 'access-antigo',
      refreshSession,
      clearSession: vi.fn(),
    });
  });

  afterEach(() => {
    httpClient.defaults.adapter = undefined;
    registerSessionBridge(null);
  });

  it('deve enviar o corpo exato (senha com espacos) sem Authorization', async () => {
    let request: InternalAxiosRequestConfig | undefined;
    httpClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      request = config;
      return { status: 200, statusText: 'OK', headers: {}, config, data: tokenResponseDto } as AxiosResponse;
    };

    await expect(authApiDatasource.login({ email: 'lojista@petapp.local', password: '  senha 1  ' })).resolves.toEqual(
      tokenResponseDto,
    );

    expect(request?.method).toBe('post');
    expect(request?.url).toBe('/auth/login');
    expect(JSON.parse(String(request?.data))).toEqual({ email: 'lojista@petapp.local', password: '  senha 1  ' });
    expect(request?.headers.get('Authorization')).toBeUndefined();
  });

  it('deve rejeitar 401 INVALID_CREDENTIALS sem tentar renovar a sessao', async () => {
    httpClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      const response = {
        status: 401,
        statusText: '',
        headers: {},
        config,
        data: { error: { code: 'INVALID_CREDENTIALS', message: 'E-mail ou senha inválidos.', details: [] } },
      } as AxiosResponse;
      throw new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, {}, response);
    };

    await expect(authApiDatasource.login({ email: 'a@b.co', password: 'x' })).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
    });
    expect(refreshSession).not.toHaveBeenCalled();
  });
});

describe('authApiDatasource (rotas publicas de conta)', () => {
  afterEach(() => {
    httpClient.defaults.adapter = undefined;
    registerSessionBridge(null);
  });

  it.each([
    ['register', '/users', () => authApiDatasource.register({ name: 'a', email: 'b', phone: 'c', password: 'd', birth_date: null, address: null })],
    ['confirmEmail', '/auth/email-verification/confirm', () => authApiDatasource.confirmEmail({ email: 'a@b.co', code: '123456' })],
    ['resendVerificationCode', '/auth/email-verification/resend', () => authApiDatasource.resendVerificationCode({ email: 'a@b.co' })],
  ])('%s deve chamar POST %s sem Authorization', async (_name, url, call) => {
    registerSessionBridge({ getAccessToken: () => 'access-antigo', refreshSession: vi.fn(), clearSession: vi.fn() });
    let request: InternalAxiosRequestConfig | undefined;
    httpClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      request = config;
      return { status: 202, statusText: 'Accepted', headers: {}, config, data: { message: 'ok' } } as AxiosResponse;
    };

    await call();

    expect(request?.method).toBe('post');
    expect(request?.url).toBe(url);
    expect(request?.headers.get('Authorization')).toBeUndefined();
  });
});

import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';

import { ApiError, SESSION_REQUIRED } from '@/data/datasource/api-error';
import { httpClient, SESSION_REQUIRED_MESSAGE } from '@/data/datasource/http-client';
import { registerSessionBridge, type SessionBridge } from '@/data/datasource/session-bridge';

function errorResponse(config: InternalAxiosRequestConfig, status: number, code: string): AxiosError {
  const response = {
    status,
    statusText: '',
    headers: {},
    config,
    data: { error: { code, message: 'erro', details: [], trace_id: 't' } },
  } as AxiosResponse;
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, {}, response);
}

function okResponse(config: InternalAxiosRequestConfig, data: unknown = {}): AxiosResponse {
  return { status: 200, statusText: 'OK', headers: {}, config, data } as AxiosResponse;
}

function authorizationOf(config: InternalAxiosRequestConfig): unknown {
  return config.headers.get('Authorization');
}

describe('httpClient', () => {
  afterEach(() => {
    httpClient.defaults.adapter = undefined;
    registerSessionBridge(null);
  });

  it('deve rejeitar com ApiError usando o corpo de erro do backend', async () => {
    httpClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      const response = {
        status: 404,
        statusText: '',
        headers: {},
        config,
        data: { error: { code: 'PET_NOT_FOUND', message: 'Pet não encontrado.', details: [], trace_id: 't1' } },
      } as AxiosResponse;
      throw new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, {}, response);
    };

    await expect(httpClient.get('/me/pets/x')).rejects.toMatchObject({
      status: 404,
      code: 'PET_NOT_FOUND',
      message: 'Pet não encontrado.',
      traceId: 't1',
    });
    await expect(httpClient.get('/me/pets/x')).rejects.toBeInstanceOf(ApiError);
  });

  it('deve devolver a resposta normalmente quando nao ha erro', async () => {
    httpClient.defaults.adapter = async (config: InternalAxiosRequestConfig) =>
      ({ status: 200, statusText: 'OK', headers: {}, config, data: { status: 'UP' } }) as AxiosResponse;

    const response = await httpClient.get('/actuator/health');

    expect(response.data).toEqual({ status: 'UP' });
  });

  it('deve usar JSON e timeout configurados', () => {
    expect(httpClient.defaults.timeout).toBe(15_000);
    expect(httpClient.defaults.headers['Content-Type']).toBe('application/json');
  });

  describe('com sessao', () => {
    let token: string | null;
    let bridge: SessionBridge;

    beforeEach(() => {
      token = 'old';
      bridge = {
        getAccessToken: () => token,
        refreshSession: vi.fn(async () => {
          token = 'new';
        }),
        clearSession: vi.fn(async () => undefined),
      };
      registerSessionBridge(bridge);
    });

    it('deve enviar Bearer em rota protegida', async () => {
      let sent: unknown;
      httpClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
        sent = authorizationOf(config);
        return okResponse(config);
      };

      await httpClient.get('/me');

      expect(sent).toBe('Bearer old');
    });

    it('nao deve enviar Authorization em rota publica mesmo com token', async () => {
      let sent: unknown = 'unset';
      httpClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
        sent = authorizationOf(config);
        return okResponse(config);
      };

      await httpClient.post('/auth/login', {});

      expect(sent).toBeUndefined();
    });

    it('nao deve enviar Authorization sem token', async () => {
      token = null;
      let sent: unknown = 'unset';
      httpClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
        sent = authorizationOf(config);
        return okResponse(config);
      };

      await httpClient.get('/me');

      expect(sent).toBeUndefined();
    });

    it('deve renovar a sessao no 401 e repetir a requisicao uma vez', async () => {
      const sentTokens: unknown[] = [];
      httpClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
        sentTokens.push(authorizationOf(config));
        if (authorizationOf(config) === 'Bearer old') throw errorResponse(config, 401, 'UNAUTHORIZED');
        return okResponse(config, { id: 1 });
      };

      const response = await httpClient.get('/me');

      expect(response.data).toEqual({ id: 1 });
      expect(bridge.refreshSession).toHaveBeenCalledTimes(1);
      expect(sentTokens).toEqual(['Bearer old', 'Bearer new']);
    });

    it('nao deve entrar em loop quando a repeticao tambem da 401', async () => {
      httpClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
        throw errorResponse(config, 401, 'UNAUTHORIZED');
      };

      await expect(httpClient.get('/me')).rejects.toMatchObject({ status: 401, code: 'UNAUTHORIZED' });

      expect(bridge.refreshSession).toHaveBeenCalledTimes(1);
      expect(bridge.clearSession).toHaveBeenCalledTimes(1);
    });

    it('deve rejeitar com o erro do refresh sem repetir a requisicao', async () => {
      const refreshError = new ApiError({ status: 401, code: 'INVALID_REFRESH_TOKEN', message: 'expirada' });
      vi.mocked(bridge.refreshSession).mockRejectedValue(refreshError);
      let calls = 0;
      httpClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
        calls += 1;
        throw errorResponse(config, 401, 'UNAUTHORIZED');
      };

      await expect(httpClient.get('/me')).rejects.toBe(refreshError);

      expect(calls).toBe(1);
    });

    it('deve rejeitar ApiError quando a ponte falha ao renovar ou limpar', async () => {
      vi.mocked(bridge.refreshSession).mockRejectedValue(new Error('localStorage falhou'));
      httpClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
        throw errorResponse(config, 401, 'UNAUTHORIZED');
      };

      await expect(httpClient.get('/me')).rejects.toBeInstanceOf(ApiError);

      vi.mocked(bridge.refreshSession).mockResolvedValue();
      vi.mocked(bridge.clearSession).mockRejectedValue(new Error('localStorage falhou'));
      await expect(httpClient.get('/me')).rejects.toBeInstanceOf(ApiError);
    });

    it('nao deve renovar em 401 INVALID_CREDENTIALS de rota publica', async () => {
      httpClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
        throw errorResponse(config, 401, 'INVALID_CREDENTIALS');
      };

      await expect(httpClient.post('/auth/login', {})).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });

      expect(bridge.refreshSession).not.toHaveBeenCalled();
    });

    it.each([403, 404])('nao deve renovar em %s de rota protegida', async (status) => {
      httpClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
        throw errorResponse(config, status, 'FORBIDDEN');
      };

      await expect(httpClient.get('/me/pets')).rejects.toMatchObject({ status });

      expect(bridge.refreshSession).not.toHaveBeenCalled();
    });


    it('deve repetir sem renovar quando o token ja mudou desde o envio', async () => {
      const sentTokens: unknown[] = [];
      httpClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
        sentTokens.push(authorizationOf(config));
        if (sentTokens.length === 1) {
          token = 'new'; // outro 401 concorrente já renovou
          throw errorResponse(config, 401, 'UNAUTHORIZED');
        }
        return okResponse(config);
      };

      await httpClient.get('/me');

      expect(bridge.refreshSession).not.toHaveBeenCalled();
      expect(sentTokens).toEqual(['Bearer old', 'Bearer new']);
    });
  });

  // WC-016: visitante (hasSession false) nunca chega à rede numa rota protegida
  describe('visitante', () => {
    let bridge: SessionBridge;
    let adapterCalls: InternalAxiosRequestConfig[];

    beforeEach(() => {
      adapterCalls = [];
      bridge = {
        getAccessToken: () => null,
        refreshSession: vi.fn(async () => undefined),
        clearSession: vi.fn(async () => undefined),
        hasSession: () => false,
      };
      registerSessionBridge(bridge);
      httpClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
        adapterCalls.push(config);
        return okResponse(config);
      };
    });

    it.each([
      ['get', '/me'],
      ['get', '/me/pets'],
      ['post', '/me/appointments'],
      ['get', '/products/x/reviews'],
    ] as const)('rota protegida (%s %s) rejeita SESSION_REQUIRED sem rede, refresh nem limpeza', async (method, url) => {
      const error: unknown = await httpClient.request({ method, url }).catch((reason: unknown) => reason);

      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({ status: null, code: SESSION_REQUIRED, message: SESSION_REQUIRED_MESSAGE });
      expect(adapterCalls).toHaveLength(0);
      expect(bridge.refreshSession).not.toHaveBeenCalled();
      expect(bridge.clearSession).not.toHaveBeenCalled();
    });

    it.each([
      ['get', '/stores'],
      ['get', '/stores/b6d9a3f0-2c1e-4f7a-9d3b-1a2b3c4d5e6f/services'],
      ['post', '/auth/login'],
    ] as const)('rota publica (%s %s) vai a rede sem Authorization', async (method, url) => {
      await httpClient.request({ method, url });

      expect(adapterCalls).toHaveLength(1);
      expect(authorizationOf(adapterCalls[0])).toBeUndefined();
    });

    it('ponte sem hasSession mantem o comportamento antigo (vai a rede)', async () => {
      registerSessionBridge({ ...bridge, hasSession: undefined, getAccessToken: () => 'old' });

      await httpClient.get('/me');

      expect(adapterCalls).toHaveLength(1);
      expect(authorizationOf(adapterCalls[0])).toBe('Bearer old');
    });

    it('com sessao (hasSession true) a rota protegida segue com Bearer', async () => {
      registerSessionBridge({ ...bridge, hasSession: () => true, getAccessToken: () => 'old' });

      await httpClient.get('/me');

      expect(authorizationOf(adapterCalls[0])).toBe('Bearer old');
    });
  });

  it('deve apenas rejeitar ApiError em 403 de lojista sem ponte registrada', async () => {
    httpClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      throw errorResponse(config, 403, 'FORBIDDEN');
    };

    await expect(httpClient.get('/merchant/store')).rejects.toBeInstanceOf(ApiError);
  });

  it('deve apenas rejeitar ApiError em 401 sem ponte registrada', async () => {
    httpClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      throw errorResponse(config, 401, 'UNAUTHORIZED');
    };

    await expect(httpClient.get('/me')).rejects.toBeInstanceOf(ApiError);
  });
});

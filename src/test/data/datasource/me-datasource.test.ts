import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios';

import { httpClient } from '@/data/datasource/http-client';
import { meDatasource } from '@/data/datasource/me-datasource';
import { registerSessionBridge } from '@/data/datasource/session-bridge';
import { customerMeDto } from '@/test/support/session';

describe('meDatasource', () => {
  afterEach(() => {
    httpClient.defaults.adapter = undefined;
    registerSessionBridge(null);
  });

  it('deve fazer GET /me com Bearer', async () => {
    registerSessionBridge({
      getAccessToken: () => 'access-1',
      refreshSession: vi.fn(),
      clearSession: vi.fn(),
    });
    let request: InternalAxiosRequestConfig | undefined;
    httpClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      request = config;
      return { status: 200, statusText: 'OK', headers: {}, config, data: customerMeDto } as AxiosResponse;
    };

    await expect(meDatasource.get()).resolves.toEqual(customerMeDto);

    expect(request?.method).toBe('get');
    expect(request?.url).toBe('/me');
    expect(request?.headers.get('Authorization')).toBe('Bearer access-1');
  });
});

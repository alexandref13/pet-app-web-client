import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios';

import { httpClient } from '@/data/datasource/http-client';
import { registerSessionBridge } from '@/data/datasource/session-bridge';
import { emailChangeDatasource } from '@/modules/auth/data/datasource/email-change-datasource';
import { tokenResponseDto } from '@/test/support/session';

describe('emailChangeDatasource', () => {
  let requests: InternalAxiosRequestConfig[];

  beforeEach(() => {
    requests = [];
    registerSessionBridge({ getAccessToken: () => 'access-1', refreshSession: vi.fn(), clearSession: vi.fn() });
    httpClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      requests.push(config);
      const data = config.url === '/me/email-change/confirm' ? tokenResponseDto : { message: 'ok' };
      return { status: config.url === '/me/email-change/confirm' ? 200 : 202, statusText: 'OK', headers: {}, config, data } as AxiosResponse;
    };
  });

  afterEach(() => {
    httpClient.defaults.adapter = undefined;
    registerSessionBridge(null);
  });

  it('as 3 rotas sao POST autenticados (Bearer) com o corpo exato do contrato', async () => {
    await expect(emailChangeDatasource.request({ new_email: 'nova@petapp.local', current_password: ' s ' })).resolves.toEqual({
      message: 'ok',
    });
    await expect(emailChangeDatasource.confirm({ code: '012345' })).resolves.toEqual(tokenResponseDto);
    await expect(emailChangeDatasource.resend()).resolves.toEqual({ message: 'ok' });

    expect(requests.map((request) => [request.method, request.url])).toEqual([
      ['post', '/me/email-change'],
      ['post', '/me/email-change/confirm'],
      ['post', '/me/email-change/resend'],
    ]);
    expect(JSON.parse(String(requests[0]?.data))).toEqual({ new_email: 'nova@petapp.local', current_password: ' s ' });
    expect(JSON.parse(String(requests[1]?.data))).toEqual({ code: '012345' });
    expect(requests[2]?.data).toBeUndefined();
    for (const request of requests) expect(request.headers.get('Authorization')).toBe('Bearer access-1');
  });
});

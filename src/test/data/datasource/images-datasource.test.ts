import { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';

import { httpClient } from '@/data/datasource/http-client';
import { imagesDatasource } from '@/data/datasource/images-datasource';
import { registerSessionBridge, type SessionBridge } from '@/data/datasource/session-bridge';
import { imageDto, makeImageFile } from '@/test/support/images';

function created(config: InternalAxiosRequestConfig): AxiosResponse {
  return { status: 201, statusText: 'Created', headers: {}, config, data: imageDto } as AxiosResponse;
}

function unauthorized(config: InternalAxiosRequestConfig): AxiosError {
  const response = {
    status: 401,
    statusText: '',
    headers: {},
    config,
    data: { error: { code: 'UNAUTHORIZED', message: 'x', details: [], trace_id: 't' } },
  } as AxiosResponse;
  return new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, {}, response);
}

describe('imagesDatasource', () => {
  afterEach(() => {
    httpClient.defaults.adapter = undefined;
    registerSessionBridge(null);
  });

  it('deve enviar POST /images como multipart com a parte file e timeout de 60 s', async () => {
    const file = makeImageFile({ name: 'cao.png' });
    let sent: InternalAxiosRequestConfig | undefined;
    httpClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      sent = config;
      return created(config);
    };

    const result = await imagesDatasource.upload(file);

    expect(result).toEqual(imageDto);
    expect(sent?.method).toBe('post');
    expect(sent?.url).toBe('/images');
    expect(sent?.timeout).toBe(60_000);
    expect(sent?.data).toBeInstanceOf(FormData);
    expect((sent?.data as FormData).get('file')).toBeInstanceOf(File);
    expect(((sent?.data as FormData).get('file') as File).name).toBe('cao.png');
    // Axios deixa o navegador escrever o multipart com o boundary (jsdom: deixa o FormData cuidar)
    expect(String(sent?.headers.get('Content-Type') ?? 'multipart/form-data')).toMatch(/^multipart\/form-data/);
  });

  it('deve renovar a sessao no 401 e repetir com o mesmo FormData', async () => {
    let token = 'old';
    const bridge: SessionBridge = {
      getAccessToken: () => token,
      refreshSession: vi.fn(async () => {
        token = 'new';
      }),
      clearSession: vi.fn(async () => undefined),
    };
    registerSessionBridge(bridge);
    const bodies: unknown[] = [];
    httpClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      bodies.push(config.data);
      if (config.headers.get('Authorization') === 'Bearer old') throw unauthorized(config);
      return created(config);
    };

    await imagesDatasource.upload(makeImageFile());

    expect(bridge.refreshSession).toHaveBeenCalledTimes(1);
    expect(bodies).toHaveLength(2);
    expect(bodies[1]).toBeInstanceOf(FormData);
    expect((bodies[1] as FormData).get('file')).toBeInstanceOf(File);
  });

  it('deve enviar DELETE /images/{id} com o id codificado', async () => {
    let sent: InternalAxiosRequestConfig | undefined;
    httpClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      sent = config;
      return { status: 204, statusText: '', headers: {}, config, data: '' } as AxiosResponse;
    };

    await imagesDatasource.remove('a/b c');

    expect(sent?.method).toBe('delete');
    expect(sent?.url).toBe('/images/a%2Fb%20c');
  });
});

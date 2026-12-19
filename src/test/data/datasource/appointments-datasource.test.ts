import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios';

import { appointmentsDatasource } from '@/data/datasource/appointments-datasource';
import { httpClient } from '@/data/datasource/http-client';

const SERVICE_ID = 'c5e70000-0000-4000-8000-000000000001';
const PET_ID = '3f2b8c1e-7d4a-4b9e-9c51-0a6d2e8f4b17';

describe('appointmentsDatasource', () => {
  let requests: InternalAxiosRequestConfig[];

  beforeEach(() => {
    requests = [];
    httpClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      requests.push(config);
      return { status: 200, statusText: 'OK', headers: {}, config, data: {} } as AxiosResponse;
    };
  });

  afterEach(() => {
    httpClient.defaults.adapter = undefined;
  });

  it('create: POST /me/appointments com o corpo como veio', async () => {
    const body = { service_id: SERVICE_ID, pet_id: PET_ID, starts_at: '2026-12-05T13:30:00Z' };

    await appointmentsDatasource.create(body);

    expect(requests[0].method).toBe('post');
    expect(requests[0].url).toBe('/me/appointments');
    expect(JSON.parse(requests[0].data as string)).toEqual(body);
  });

  it('get: id codificado no caminho', async () => {
    await appointmentsDatasource.get('a/b');

    expect(requests[0].method).toBe('get');
    expect(requests[0].url).toBe('/me/appointments/a%2Fb');
  });

  it('list: GET /me/appointments com scope, page e size na busca', async () => {
    await appointmentsDatasource.list({ scope: 'past', page: 2, size: 20 });

    expect(requests[0].method).toBe('get');
    expect(requests[0].url).toBe('/me/appointments');
    expect(requests[0].params).toEqual({ scope: 'past', page: 2, size: 20 });
  });

  it('cancel: POST /me/appointments/{id}/cancel sem corpo, id codificado', async () => {
    await appointmentsDatasource.cancel('a/b');

    expect(requests[0].method).toBe('post');
    expect(requests[0].url).toBe('/me/appointments/a%2Fb/cancel');
    expect(requests[0].data).toBeUndefined();
  });
});

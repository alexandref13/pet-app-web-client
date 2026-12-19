import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios';

import { httpClient } from '@/data/datasource/http-client';
import { petsDatasource } from '@/modules/pets/data/datasource/pets-datasource';
import { PET_ID, petDto } from '@/test/support/pets';

const BODY = {
  name: 'Thor',
  size: 'BIG',
  breed: 'Golden Retriever',
  sex: 'MALE',
  is_vaccinated: true,
  is_neutered: null,
  special_care: null,
};

describe('petsDatasource', () => {
  let requests: InternalAxiosRequestConfig[];

  beforeEach(() => {
    requests = [];
    httpClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      requests.push(config);
      const data = config.method === 'get' && config.url === '/me/pets' ? [petDto] : petDto;
      return { status: 200, statusText: 'OK', headers: {}, config, data } as AxiosResponse;
    };
  });

  afterEach(() => {
    httpClient.defaults.adapter = undefined;
  });

  it.each([
    ['list', () => petsDatasource.list(), 'get', '/me/pets'],
    ['get', () => petsDatasource.get(PET_ID), 'get', `/me/pets/${PET_ID}`],
    ['create', () => petsDatasource.create(BODY), 'post', '/me/pets'],
    ['update', () => petsDatasource.update(PET_ID, BODY), 'put', `/me/pets/${PET_ID}`],
    ['remove', () => petsDatasource.remove(PET_ID), 'delete', `/me/pets/${PET_ID}`],
  ])('%s usa o metodo e a rota do contrato', async (_name, call, method, url) => {
    await call();

    expect(requests).toHaveLength(1);
    expect(requests[0].method).toBe(method);
    expect(requests[0].url).toBe(url);
  });

  it('envia o corpo JSON no POST e no PUT', async () => {
    await petsDatasource.create(BODY);
    await petsDatasource.update(PET_ID, BODY);

    expect(JSON.parse(String(requests[0].data))).toEqual(BODY);
    expect(JSON.parse(String(requests[1].data))).toEqual(BODY);
  });

  it('codifica o id: nunca vira outro segmento da rota', async () => {
    await petsDatasource.get('../users');

    expect(requests[0].url).toBe('/me/pets/..%2Fusers');
  });
});

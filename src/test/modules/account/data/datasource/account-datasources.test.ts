import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios';

import { httpClient } from '@/data/datasource/http-client';
import { addressesDatasource } from '@/modules/account/data/datasource/addresses-datasource';
import { passwordDatasource } from '@/modules/account/data/datasource/password-datasource';
import { profileDatasource } from '@/modules/account/data/datasource/profile-datasource';
import { ADDRESS_ID, defaultAddressDto } from '@/test/support/account';
import { customerMeDto, tokenResponseDto } from '@/test/support/session';

const ADDRESS_BODY = {
  label: 'Casa',
  zip_code: '01310100',
  street: 'Avenida Paulista',
  number: '1000',
  complement: null,
  neighborhood: 'Bela Vista',
  city: 'São Paulo',
  state: 'SP',
};

describe('datasources da conta', () => {
  let requests: InternalAxiosRequestConfig[];

  beforeEach(() => {
    requests = [];
    httpClient.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      requests.push(config);
      let data: unknown = defaultAddressDto;
      if (config.url === '/me') data = customerMeDto;
      if (config.url === '/me/password') data = tokenResponseDto;
      if (config.method === 'get') data = [defaultAddressDto];
      return { status: 200, statusText: 'OK', headers: {}, config, data } as AxiosResponse;
    };
  });

  afterEach(() => {
    httpClient.defaults.adapter = undefined;
  });

  it.each([
    ['perfil', () => profileDatasource.update({ name: 'Ana', phone: '11987654321', birth_date: null }), 'put', '/me'],
    [
      'senha',
      () => passwordDatasource.change({ current_password: 'a', new_password: 'b', new_password_confirmation: 'b' }),
      'put',
      '/me/password',
    ],
    ['lista', () => addressesDatasource.list(), 'get', '/me/addresses'],
    ['cadastro', () => addressesDatasource.create(ADDRESS_BODY), 'post', '/me/addresses'],
    ['edicao', () => addressesDatasource.update(ADDRESS_ID, ADDRESS_BODY), 'put', `/me/addresses/${ADDRESS_ID}`],
    ['padrao', () => addressesDatasource.setDefault(ADDRESS_ID), 'put', `/me/addresses/${ADDRESS_ID}/default`],
    ['exclusao', () => addressesDatasource.remove(ADDRESS_ID), 'delete', `/me/addresses/${ADDRESS_ID}`],
  ])('%s usa o metodo e a rota do contrato', async (_name, call, method, url) => {
    await call();

    expect(requests).toHaveLength(1);
    expect(requests[0].method).toBe(method);
    expect(requests[0].url).toBe(url);
  });

  it('o id do endereco vai codificado (nunca vira outro segmento da rota)', async () => {
    await addressesDatasource.remove('a/b?c');

    expect(requests[0].url).toBe('/me/addresses/a%2Fb%3Fc');
  });

  it('PUT /me manda o corpo como recebido (phone incluido)', async () => {
    await profileDatasource.update({ name: 'Ana', phone: '11987654321', birth_date: '1990-05-20' });

    expect(JSON.parse(requests[0].data as string)).toEqual({
      name: 'Ana',
      phone: '11987654321',
      birth_date: '1990-05-20',
    });
  });
});

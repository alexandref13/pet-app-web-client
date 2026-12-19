import { ApiError, INVALID_RESPONSE } from '@/data/datasource/api-error';
import { httpClient } from '@/data/datasource/http-client';
import {
  STORE_SERVICES_PAGE_SIZE,
  STORES_PAGE_SIZE,
  storesDatasource,
} from '@/modules/stores/data/datasource/stores-datasource';
import type {
  StoreDto,
  StorePageDto,
  StoreProfileDto,
  StoreServiceDto,
  StoreServicePageDto,
} from '@/modules/stores/data/dtos/store-dto';
import {
  storesRepository,
  toStore,
  toStorePage,
  toStoreProfile,
  toStoreService,
  toStoreServicePage,
} from '@/modules/stores/data/repository/stores-repository';
import {
  bareStoreProfileDto,
  otherStoreDto,
  SERVICE_ID,
  serviceDto,
  servicePageDto,
  STORE_ID,
  STORE_PHOTO_SRC,
  storeDto,
  storePageDto,
  storeProfileDto,
} from '@/test/support/stores';

function expectInvalid(run: () => unknown) {
  try {
    run();
  } catch (error) {
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).code).toBe(INVALID_RESPONSE);
    return;
  }
  throw new Error('deveria falhar com INVALID_RESPONSE');
}

describe('storesDatasource.list', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('pede GET /stores com offers, page 0-based e size 20, sem q quando a busca é vazia', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue({ data: storePageDto({ items: [] }) });

    await storesDatasource.list({ offer: 'services', q: '', page: 0 });

    expect(get).toHaveBeenCalledWith('/stores', { params: { offers: 'services', page: 0, size: STORES_PAGE_SIZE } });
    expect(STORES_PAGE_SIZE).toBe(20);
  });

  it('envia q com o termo', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue({ data: storePageDto({ items: [] }) });

    await storesDatasource.list({ offer: 'services', q: 'banho', page: 2 });

    expect(get).toHaveBeenCalledWith('/stores', { params: { offers: 'services', q: 'banho', page: 2, size: 20 } });
  });

  it('get pede GET /stores/<id> com o id codificado', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue({ data: storeProfileDto });

    await storesDatasource.get(STORE_ID);
    await storesDatasource.get('a/b');

    expect(get).toHaveBeenNthCalledWith(1, `/stores/${STORE_ID}`);
    expect(get).toHaveBeenNthCalledWith(2, '/stores/a%2Fb');
  });

  it('listServices pede GET /stores/<id>/services com page e size 20, sem q', async () => {
    const get = vi.spyOn(httpClient, 'get').mockResolvedValue({ data: servicePageDto({ items: [] }) });

    await storesDatasource.listServices(STORE_ID, 1);

    expect(get).toHaveBeenCalledWith(`/stores/${STORE_ID}/services`, { params: { page: 1, size: 20 } });
    expect(STORE_SERVICES_PAGE_SIZE).toBe(20);
  });
});

describe('stores-repository', () => {
  it('mapeia a loja (id, nome, foto e bairro/cidade/UF)', () => {
    expect(toStore(storeDto)).toEqual({
      id: STORE_ID,
      name: 'Loja Demo Pet App',
      imageUrl: STORE_PHOTO_SRC,
      address: { neighborhood: 'Bela Vista', city: 'São Paulo', state: 'SP' },
    });
  });

  it('loja sem foto e sem endereço: null nos dois', () => {
    expect(toStore(otherStoreDto)).toEqual({ ...toStore(otherStoreDto), imageUrl: null, address: null });
  });

  it.each([
    ['image_url em branco', { image_url: '   ' }],
    ['image_url que não é texto', { image_url: 42 }],
  ])('%s → sem foto', (_, patch) => {
    expect(toStore({ ...storeDto, ...patch } as unknown as StoreDto).imageUrl).toBeNull();
  });

  it.each([
    ['bairro em branco', { neighborhood: ' ' }],
    ['cidade ausente', { city: undefined }],
    ['UF que não é texto', { state: 35 }],
  ])('endereço com %s → endereço não informado (tudo ou nada)', (_, patch) => {
    const dto = { ...storeDto, address: { ...storeDto.address, ...patch } } as unknown as StoreDto;

    expect(toStore(dto).address).toBeNull();
  });

  it('endereço que não é objeto → null', () => {
    expect(toStore({ ...storeDto, address: 'Rua X' } as unknown as StoreDto).address).toBeNull();
  });

  it('mapeia a página com os totais', () => {
    const page = toStorePage(storePageDto({ items: [storeDto, otherStoreDto], page: 1, totalItems: 22, totalPages: 2 }));

    expect(page).toEqual({ items: [toStore(storeDto), toStore(otherStoreDto)], page: 1, size: 20, totalItems: 22, totalPages: 2 });
  });

  it.each([
    ['corpo null', null],
    ['corpo array', []],
    ['items ausente', { ...storePageDto({ items: [] }), items: undefined }],
    ['items que não é lista', { ...storePageDto({ items: [] }), items: {} }],
    ['total_items texto', { ...storePageDto({ items: [] }), total_items: '3' }],
    ['total_pages ausente', { ...storePageDto({ items: [] }), total_pages: undefined }],
    ['page negativa', { ...storePageDto({ items: [] }), page: -1 }],
    ['item sem id', storePageDto({ items: [{ ...storeDto, id: undefined } as unknown as StoreDto] })],
    ['item com nome em branco', storePageDto({ items: [{ ...storeDto, name: ' ' }] })],
    ['item null', storePageDto({ items: [null as unknown as StoreDto] })],
  ])('%s → INVALID_RESPONSE', (_, body) => {
    expectInvalid(() => toStorePage(body as unknown as StorePageDto));
  });

  it('list busca no datasource e mapeia', async () => {
    const list = vi.spyOn(storesDatasource, 'list').mockResolvedValue(storePageDto({ items: [storeDto] }));

    const page = await storesRepository.list({ offer: 'services', q: 'demo', page: 0 });

    expect(list).toHaveBeenCalledWith({ offer: 'services', q: 'demo', page: 0 });
    expect(page.items).toEqual([toStore(storeDto)]);
    list.mockRestore();
  });
});

describe('stores-repository — perfil da loja', () => {
  it('mapeia o perfil do seed: endereço completo, contatos e offers', () => {
    expect(toStoreProfile(storeProfileDto)).toEqual({
      id: STORE_ID,
      name: 'Loja Demo Pet App',
      imageUrl: STORE_PHOTO_SRC,
      address: {
        zipCode: '01310100',
        street: 'Avenida Paulista',
        number: '1000',
        complement: 'Loja 3',
        neighborhood: 'Bela Vista',
        city: 'São Paulo',
        state: 'SP',
      },
      phone: '1133334444',
      whatsapp: '11999998888',
      social: {
        instagram: { handle: 'lojademo', url: 'https://www.instagram.com/lojademo' },
        tiktok: { handle: 'lojademo', url: 'https://www.tiktok.com/@lojademo' },
        facebook: { url: 'https://www.facebook.com/lojademo' },
        website: { url: 'https://lojademo.example/' },
      },
      offers: { products: true, services: true },
    });
  });

  it('loja sem foto, endereço nem contatos', () => {
    expect(toStoreProfile(bareStoreProfileDto)).toEqual({
      ...toStoreProfile(bareStoreProfileDto),
      imageUrl: null,
      address: null,
      phone: null,
      whatsapp: null,
      social: { instagram: null, tiktok: null, facebook: null, website: null },
    });
  });

  it.each([
    ['corpo antigo só com { id, name } (sem offers)', { id: STORE_ID, name: 'Loja Demo Pet App' }],
    ['offers.services ausente', { ...storeProfileDto, offers: { products: true } }],
    ['offers.products texto', { ...storeProfileDto, offers: { products: 'true', services: true } }],
    ['offers null', { ...storeProfileDto, offers: null }],
    ['sem id', { ...storeProfileDto, id: undefined }],
    ['nome em branco', { ...storeProfileDto, name: '  ' }],
    ['corpo null', null],
  ])('%s → INVALID_RESPONSE', (_, body) => {
    expectInvalid(() => toStoreProfile(body as unknown as StoreProfileDto));
  });

  it.each([
    ['telefone com 9 dígitos', { phone: '113333444' }],
    ['telefone com máscara', { phone: '(11) 3333-4444' }],
    ['whatsapp com 12 dígitos', { whatsapp: '551199999888' }],
    ['telefone número', { phone: 1133334444 }],
  ])('%s → contato escondido (tolerante)', (_, patch) => {
    const profile = toStoreProfile({ ...storeProfileDto, ...patch } as unknown as StoreProfileDto);
    const key = Object.keys(patch)[0] as 'phone' | 'whatsapp';

    expect(profile[key]).toBeNull();
    expect(profile.name).toBe('Loja Demo Pet App');
  });

  it.each([
    ['instagram com javascript:', { instagram: { handle: 'x', url: 'javascript:alert(1)' } }, 'instagram'],
    ['instagram sem handle', { instagram: { handle: ' ', url: 'https://www.instagram.com/x' } }, 'instagram'],
    ['tiktok sem url', { tiktok: { handle: 'x' } }, 'tiktok'],
    ['facebook com ftp', { facebook: { url: 'ftp://facebook.com/x' } }, 'facebook'],
    ['site relativo', { website: { url: '/site' } }, 'website'],
    ['site que não é objeto', { website: 'https://x.example' }, 'website'],
  ])('%s → só esse contato some', (_, patch, key) => {
    const profile = toStoreProfile({ ...storeProfileDto, social: { ...storeProfileDto.social, ...patch } } as unknown as StoreProfileDto);

    expect(profile.social).toEqual({ ...toStoreProfile(storeProfileDto).social, [key]: null });
  });

  it('social ausente → nenhum contato social (sem quebrar)', () => {
    const profile = toStoreProfile({ ...storeProfileDto, social: undefined } as unknown as StoreProfileDto);

    expect(profile.social).toEqual({ instagram: null, tiktok: null, facebook: null, website: null });
  });

  it.each([
    ['CEP em branco', { zip_code: ' ' }],
    ['rua ausente', { street: undefined }],
    ['número em branco', { number: '' }],
    ['bairro em branco', { neighborhood: ' ' }],
  ])('endereço com %s → null (tudo ou nada)', (_, patch) => {
    const dto = { ...storeProfileDto, address: { ...storeProfileDto.address, ...patch } } as unknown as StoreProfileDto;

    expect(toStoreProfile(dto).address).toBeNull();
  });

  it('complemento em branco → null', () => {
    const dto = { ...storeProfileDto, address: { ...storeProfileDto.address, complement: '  ' } } as StoreProfileDto;

    expect(toStoreProfile(dto).address?.complement).toBeNull();
  });

  it('get busca no datasource e mapeia', async () => {
    const get = vi.spyOn(storesDatasource, 'get').mockResolvedValue(storeProfileDto);

    expect(await storesRepository.get(STORE_ID)).toEqual(toStoreProfile(storeProfileDto));
    expect(get).toHaveBeenCalledWith(STORE_ID);
    get.mockRestore();
  });
});

describe('stores-repository — serviços da loja', () => {
  it('mapeia o serviço', () => {
    expect(toStoreService(serviceDto)).toEqual({
      id: SERVICE_ID,
      type: 'BATH',
      name: 'Banho',
      priceCents: 5490,
      durationMinutes: 45,
      acceptedSizes: ['SMALL', 'MID', 'BIG'],
      imageUrl: null,
    });
  });

  it('foto do serviço passa pelo proxy /api', () => {
    const dto = { ...serviceDto, image_url: 'http://localhost:8080/images/9b1f0c2e-3a4d-4e5f-8a6b-7c8d9e0f1a2b' };

    expect(toStoreService(dto).imageUrl).toBe('/api/images/9b1f0c2e-3a4d-4e5f-8a6b-7c8d9e0f1a2b');
  });

  it.each([
    ['ausente', undefined, ['SMALL', 'MID', 'BIG']],
    ['null', null, ['SMALL', 'MID', 'BIG']],
    ['fora de ordem', ['BIG', 'SMALL'], ['SMALL', 'BIG']],
    ['com código desconhecido', ['SMALL', 'HUGE'], ['SMALL']],
    ['só desconhecidos', ['HUGE'], []],
  ])('accepted_sizes %s', (_, sizes, expected) => {
    const dto = { ...serviceDto, accepted_sizes: sizes } as unknown as StoreServiceDto;

    expect(toStoreService(dto).acceptedSizes).toEqual(expected);
  });

  it.each([
    ['accepted_sizes []', { accepted_sizes: [] }],
    ['accepted_sizes texto', { accepted_sizes: 'SMALL' }],
    ['preço zero', { price_cents: 0 }],
    ['preço decimal', { price_cents: 54.9 }],
    ['preço texto', { price_cents: '5490' }],
    ['duração negativa', { duration_minutes: -30 }],
    ['duração ausente', { duration_minutes: undefined }],
    ['tipo ausente', { type: undefined }],
    ['nome em branco', { name: ' ' }],
    ['sem id', { id: undefined }],
  ])('%s → INVALID_RESPONSE', (_, patch) => {
    expectInvalid(() => toStoreService({ ...serviceDto, ...patch } as unknown as StoreServiceDto));
  });

  it('tipo desconhecido é aceito (vira "Outro" na tela)', () => {
    expect(toStoreService({ ...serviceDto, type: 'MASSAGE' }).type).toBe('MASSAGE');
  });

  it('mapeia a página e falha fechado com totais inválidos', () => {
    expect(toStoreServicePage(servicePageDto({ items: [serviceDto], totalItems: 21 }))).toEqual({
      items: [toStoreService(serviceDto)],
      page: 0,
      size: 20,
      totalItems: 21,
      totalPages: 2,
    });
    expectInvalid(() => toStoreServicePage({ ...servicePageDto({ items: [] }), total_pages: '1' } as unknown as StoreServicePageDto));
    expectInvalid(() => toStoreServicePage(null as unknown as StoreServicePageDto));
  });

  it('listServices busca no datasource e mapeia', async () => {
    const list = vi.spyOn(storesDatasource, 'listServices').mockResolvedValue(servicePageDto({ items: [serviceDto] }));

    const page = await storesRepository.listServices(STORE_ID, 2);

    expect(list).toHaveBeenCalledWith(STORE_ID, 2);
    expect(page.items).toEqual([toStoreService(serviceDto)]);
    list.mockRestore();
  });
});

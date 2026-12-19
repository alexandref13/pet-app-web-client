import { ApiError, INVALID_RESPONSE } from '@/data/datasource/api-error';
import { httpClient } from '@/data/datasource/http-client';
import { STORES_PAGE_SIZE, storesDatasource } from '@/modules/stores/data/datasource/stores-datasource';
import type { StoreDto, StorePageDto } from '@/modules/stores/data/dtos/store-dto';
import { storesRepository, toStore, toStorePage } from '@/modules/stores/data/repository/stores-repository';
import { otherStoreDto, STORE_ID, STORE_PHOTO_SRC, storeDto, storePageDto } from '@/test/support/stores';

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

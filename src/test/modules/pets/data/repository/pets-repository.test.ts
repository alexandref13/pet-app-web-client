import { ApiError, INVALID_RESPONSE } from '@/data/datasource/api-error';
import { imagesDatasource } from '@/data/datasource/images-datasource';
import { petsDatasource } from '@/modules/pets/data/datasource/pets-datasource';
import type { PetDto } from '@/modules/pets/data/dtos/pet-dto';
import type { PetInput } from '@/modules/pets/data/models/pet';
import { petsRepository, toPet, toPetList, toPetRequestDto } from '@/modules/pets/data/repository/pets-repository';
import { imageDto, makeImageFile } from '@/test/support/images';
import { PET_ID, PHOTO_ID, petDto, petNotFoundError } from '@/test/support/pets';

vi.mock('@/modules/pets/data/datasource/pets-datasource');
vi.mock('@/data/datasource/images-datasource');

const input: PetInput = {
  name: 'Thor',
  size: 'BIG',
  breed: 'Golden Retriever',
  sex: 'MALE',
  isVaccinated: true,
  isNeutered: null,
  specialCare: null,
};

function expectInvalidResponse(run: () => unknown) {
  try {
    run();
  } catch (error) {
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).code).toBe(INVALID_RESPONSE);
    return;
  }
  throw new Error('deveria falhar fechado');
}

describe('toPet', () => {
  it('mapeia todos os campos (owner_id descartado)', () => {
    expect(
      toPet({
        ...petDto,
        is_neutered: false,
        special_care: 'Alergia a frango',
        photo_image_id: PHOTO_ID,
        photo_url: `http://localhost:8080/images/${PHOTO_ID}`,
      }),
    ).toEqual({
      id: PET_ID,
      name: 'Thor',
      size: 'BIG',
      breed: 'Golden Retriever',
      sex: 'MALE',
      isVaccinated: true,
      isNeutered: false,
      specialCare: 'Alergia a frango',
      photoImageId: PHOTO_ID,
      // VITE_API_URL relativa (/api) nos testes: a foto do backend passa pelo mesmo proxy
      photoUrl: expect.stringContaining(`/images/${PHOTO_ID}`),
      createdAt: '2026-11-01T10:00:00Z',
      updatedAt: '2026-11-02T10:00:00Z',
    });
  });

  it('mantem null nos tri-estados e sem foto', () => {
    const result = toPet({ ...petDto, is_vaccinated: null });

    expect(result.isVaccinated).toBeNull();
    expect(result.isNeutered).toBeNull();
    expect(result.photoUrl).toBeNull();
    expect(result.photoImageId).toBeNull();
  });

  it.each([
    ['porte desconhecido', { ...petDto, size: 'HUGE' }],
    ['sexo desconhecido', { ...petDto, sex: 'OTHER' }],
    ['porte ausente', { ...petDto, size: undefined }],
  ])('%s falha fechado com INVALID_RESPONSE', (_label, dto) => {
    expectInvalidResponse(() => toPet(dto as unknown as PetDto));
  });

  it.each([null, 'texto', [petDto]])('corpo que nao e objeto (%j) falha fechado', (dto) => {
    expectInvalidResponse(() => toPet(dto as unknown as PetDto));
  });

  it('lista vira { items } na ordem da API; corpo que nao e lista falha fechado', () => {
    expect(toPetList([petDto, { ...petDto, id: 'b', name: 'Mel' }]).items.map((item) => item.name)).toEqual([
      'Thor',
      'Mel',
    ]);
    expectInvalidResponse(() => toPetList({ items: [] } as unknown as PetDto[]));
  });
});

describe('toPetRequestDto', () => {
  it('escreve as 7 chaves e omite photo_image_id quando indefinido', () => {
    const dto = toPetRequestDto(input);

    expect(dto).toEqual({
      name: 'Thor',
      size: 'BIG',
      breed: 'Golden Retriever',
      sex: 'MALE',
      is_vaccinated: true,
      is_neutered: null,
      special_care: null,
    });
    expect(Object.keys(dto)).toHaveLength(7);
    expect('photo_image_id' in dto).toBe(false);
  });

  it.each([
    [null, null],
    [PHOTO_ID, PHOTO_ID],
  ])('photo_image_id %j entra no corpo', (photoImageId, expected) => {
    expect(toPetRequestDto(input, photoImageId)).toEqual({ ...toPetRequestDto(input), photo_image_id: expected });
  });
});

describe('petsRepository', () => {
  beforeEach(() => {
    vi.mocked(imagesDatasource.upload).mockResolvedValue({ ...imageDto, id: PHOTO_ID });
    vi.mocked(imagesDatasource.remove).mockResolvedValue(undefined);
  });

  it('create com foto: upload antes e o id no corpo', async () => {
    vi.mocked(petsDatasource.create).mockResolvedValue(petDto);

    await petsRepository.create(input, { type: 'replace', file: makeImageFile() });

    expect(imagesDatasource.upload).toHaveBeenCalledTimes(1);
    expect(petsDatasource.create).toHaveBeenCalledWith({ ...toPetRequestDto(input), photo_image_id: PHOTO_ID });
  });

  it('update com foto e PET_NOT_FOUND: apaga a imagem enviada e repassa o erro', async () => {
    vi.mocked(petsDatasource.update).mockRejectedValue(petNotFoundError());

    await expect(petsRepository.update(PET_ID, input, { type: 'replace', file: makeImageFile() })).rejects.toMatchObject(
      { code: 'PET_NOT_FOUND' },
    );

    expect(imagesDatasource.remove).toHaveBeenCalledWith(PHOTO_ID);
  });

  it.each([
    ['keep', { type: 'keep' } as const, undefined],
    ['remove', { type: 'remove' } as const, null],
  ])('update %s: sem upload, photo_image_id %j', async (_label, photo, expected) => {
    vi.mocked(petsDatasource.update).mockResolvedValue(petDto);

    await petsRepository.update(PET_ID, input, photo);

    expect(imagesDatasource.upload).not.toHaveBeenCalled();
    const body = vi.mocked(petsDatasource.update).mock.calls[0][1];
    expect(body.photo_image_id).toBe(expected);
    expect('photo_image_id' in body).toBe(expected !== undefined);
  });

  it('resposta fora do contrato depois de salvar nao apaga a imagem (ja em uso pelo pet)', async () => {
    vi.mocked(petsDatasource.create).mockResolvedValue({ ...petDto, size: 'HUGE' });

    await expect(petsRepository.create(input, { type: 'replace', file: makeImageFile() })).rejects.toMatchObject({
      code: INVALID_RESPONSE,
    });

    expect(imagesDatasource.remove).not.toHaveBeenCalled();
  });
});

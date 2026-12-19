import { ApiError } from '@/data/datasource/api-error';
import { imagesDatasource } from '@/data/datasource/images-datasource';
import { toUser } from '@/data/repository/me-repository';
import { profileDatasource } from '@/modules/account/data/datasource/profile-datasource';
import type { ProfileInput } from '@/modules/account/data/models/profile';
import { profileRepository, toUpdateProfileRequestDto } from '@/modules/account/data/repository/profile-repository';
import { imageDto, makeImageFile } from '@/test/support/images';
import { customerMeDto } from '@/test/support/session';

vi.mock('@/modules/account/data/datasource/profile-datasource');
vi.mock('@/data/datasource/images-datasource');

const UPLOADED_ID = 'b7e6d5c4-3a2b-4c1d-8e9f-0a1b2c3d4e5f';
const input: ProfileInput = { name: 'Ana Souza', phone: '11987654321', birthDate: null };

describe('profileRepository', () => {
  beforeEach(() => {
    vi.mocked(profileDatasource.update).mockResolvedValue(customerMeDto);
    vi.mocked(imagesDatasource.upload).mockResolvedValue({ ...imageDto, id: UPLOADED_ID });
    vi.mocked(imagesDatasource.remove).mockResolvedValue(undefined);
  });

  it('manter a foto: corpo com name, phone e birth_date e SEM a chave photo_image_id', async () => {
    const user = await profileRepository.update(input, { type: 'keep' });

    const body = vi.mocked(profileDatasource.update).mock.calls[0][0];
    expect(body).toEqual({ name: 'Ana Souza', phone: '11987654321', birth_date: null });
    expect(Object.hasOwn(body, 'photo_image_id')).toBe(false);
    expect(imagesDatasource.upload).not.toHaveBeenCalled();
    expect(user).toEqual(toUser(customerMeDto));
  });

  it('remover a foto: photo_image_id null, com phone', async () => {
    await profileRepository.update(input, { type: 'remove' });

    expect(profileDatasource.update).toHaveBeenCalledWith({
      name: 'Ana Souza',
      phone: '11987654321',
      birth_date: null,
      photo_image_id: null,
    });
  });

  it('foto nova: POST /images antes e o id vai como photo_image_id', async () => {
    await profileRepository.update({ ...input, birthDate: '1990-05-20' }, { type: 'replace', file: makeImageFile() });

    expect(imagesDatasource.upload).toHaveBeenCalledTimes(1);
    expect(vi.mocked(imagesDatasource.upload).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(profileDatasource.update).mock.invocationCallOrder[0],
    );
    expect(profileDatasource.update).toHaveBeenCalledWith({
      name: 'Ana Souza',
      phone: '11987654321',
      birth_date: '1990-05-20',
      photo_image_id: UPLOADED_ID,
    });
  });

  it('PUT /me 500 depois do upload: apaga a imagem enviada e repassa o erro', async () => {
    const failure = new ApiError({ status: 500, code: 'INTERNAL_ERROR', message: 'Erro.' });
    vi.mocked(profileDatasource.update).mockRejectedValue(failure);

    await expect(profileRepository.update(input, { type: 'replace', file: makeImageFile() })).rejects.toBe(failure);
    expect(imagesDatasource.remove).toHaveBeenCalledWith(UPLOADED_ID);
  });

  it('PUT /me sem resposta (rede) depois do upload: a imagem fica (o salvamento pode ter sido aplicado)', async () => {
    vi.mocked(profileDatasource.update).mockRejectedValue(
      new ApiError({ status: null, code: 'NETWORK_ERROR', message: 'Sem conexão.' }),
    );

    await expect(profileRepository.update(input, { type: 'replace', file: makeImageFile() })).rejects.toBeInstanceOf(
      ApiError,
    );
    expect(imagesDatasource.remove).not.toHaveBeenCalled();
  });

  it('toUpdateProfileRequestDto: phone sempre presente; undefined omite a foto', () => {
    expect(toUpdateProfileRequestDto(input)).toEqual({ name: 'Ana Souza', phone: '11987654321', birth_date: null });
    expect(toUpdateProfileRequestDto(input, null)).toHaveProperty('photo_image_id', null);
  });
});

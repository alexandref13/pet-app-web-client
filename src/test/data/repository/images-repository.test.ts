import { ApiError } from '@/data/datasource/api-error';
import { imagesDatasource } from '@/data/datasource/images-datasource';
import { imagesRepository, saveWithPhoto, toUploadedImage } from '@/data/repository/images-repository';
import { imageDto, makeImageFile } from '@/test/support/images';

vi.mock('@/data/datasource/images-datasource');

function apiError(status: number | null, code = 'X'): ApiError {
  return new ApiError({ status, code, message: 'falhou' });
}

describe('toUploadedImage', () => {
  it('deve guardar id e url', () => {
    expect(toUploadedImage(imageDto)).toEqual({ id: 'img-new', url: imageDto.url });
  });
});

describe('imagesRepository.upload', () => {
  it('deve devolver a imagem enviada', async () => {
    vi.mocked(imagesDatasource.upload).mockResolvedValue(imageDto);

    await expect(imagesRepository.upload(makeImageFile())).resolves.toEqual({ id: 'img-new', url: imageDto.url });
  });
});

describe('saveWithPhoto', () => {
  beforeEach(() => {
    vi.mocked(imagesDatasource.upload).mockResolvedValue(imageDto);
    vi.mocked(imagesDatasource.remove).mockResolvedValue(undefined);
  });

  it('keep deve salvar sem photo_image_id (undefined) e sem upload', async () => {
    const save = vi.fn().mockResolvedValue('ok');

    await expect(saveWithPhoto({ type: 'keep' }, save)).resolves.toBe('ok');

    expect(save).toHaveBeenCalledWith(undefined);
    expect(imagesDatasource.upload).not.toHaveBeenCalled();
  });

  it('remove deve salvar com null e sem upload', async () => {
    const save = vi.fn().mockResolvedValue('ok');

    await saveWithPhoto({ type: 'remove' }, save);

    expect(save).toHaveBeenCalledWith(null);
    expect(imagesDatasource.upload).not.toHaveBeenCalled();
  });

  it('replace deve enviar a imagem e depois salvar com o id', async () => {
    const order: string[] = [];
    vi.mocked(imagesDatasource.upload).mockImplementation(async () => {
      order.push('upload');
      return imageDto;
    });
    const save = vi.fn(async () => {
      order.push('save');
      return 'ok';
    });
    const file = makeImageFile();

    await saveWithPhoto({ type: 'replace', file }, save);

    expect(imagesDatasource.upload).toHaveBeenCalledWith(file);
    expect(save).toHaveBeenCalledWith('img-new');
    expect(order).toEqual(['upload', 'save']);
    expect(imagesDatasource.remove).not.toHaveBeenCalled();
  });

  it.each([422, 404, 409, 500])('deve apagar a imagem enviada uma vez quando o salvamento falha com %i', async (status) => {
    const error = apiError(status);
    const save = vi.fn().mockRejectedValue(error);

    await expect(saveWithPhoto({ type: 'replace', file: makeImageFile() }, save)).rejects.toBe(error);

    expect(imagesDatasource.remove).toHaveBeenCalledTimes(1);
    expect(imagesDatasource.remove).toHaveBeenCalledWith('img-new');
  });

  it('deve ignorar a falha do DELETE e relancar o erro original', async () => {
    const error = apiError(500);
    vi.mocked(imagesDatasource.remove).mockRejectedValue(apiError(500, 'OUTRO'));

    await expect(
      saveWithPhoto({ type: 'replace', file: makeImageFile() }, vi.fn().mockRejectedValue(error)),
    ).rejects.toBe(error);
  });

  it.each([
    ['rede/timeout', apiError(null, 'NETWORK_ERROR')],
    ['401', apiError(401, 'UNAUTHORIZED')],
    ['403', apiError(403, 'FORBIDDEN')],
    ['erro desconhecido', new Error('x')],
  ])('nao deve apagar a imagem quando o salvamento falha por %s', async (_name, error) => {
    await expect(
      saveWithPhoto({ type: 'replace', file: makeImageFile() }, vi.fn().mockRejectedValue(error)),
    ).rejects.toBe(error);

    expect(imagesDatasource.remove).not.toHaveBeenCalled();
  });

  it('nao deve salvar quando o upload falha', async () => {
    const error = apiError(415, 'UNSUPPORTED_IMAGE_TYPE');
    vi.mocked(imagesDatasource.upload).mockRejectedValue(error);
    const save = vi.fn();

    await expect(saveWithPhoto({ type: 'replace', file: makeImageFile() }, save)).rejects.toBe(error);

    expect(save).not.toHaveBeenCalled();
    expect(imagesDatasource.remove).not.toHaveBeenCalled();
  });
});

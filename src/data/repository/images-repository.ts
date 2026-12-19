import { isApiError } from '@/data/datasource/api-error';
import { imagesDatasource } from '@/data/datasource/images-datasource';
import type { ImageDto } from '@/data/dtos/image-dto';
import type { PhotoChange, UploadedImage } from '@/data/models/image';

export function toUploadedImage(dto: ImageDto): UploadedImage {
  return { id: dto.id, url: dto.url };
}

// Só apaga a imagem órfã quando o servidor respondeu ao salvar. Sem resposta (rede/timeout) o salvamento
// pode ter sido aplicado; 401/403 = sessão acabou (um DELETE sem token tentaria refresh e poderia trocar o
// aviso de fim de sessão).
function shouldDeleteOrphan(error: unknown): boolean {
  return isApiError(error) && error.status !== null && error.status !== 401 && error.status !== 403;
}

// Erros que vieram do POST /images (e não do salvamento que vem depois): a mesma instância, só marcada, para o
// formulário mostrar 429/507 do envio da foto no campo da foto (WC-009) sem mudar o tipo do erro
const uploadFailures = new WeakSet<object>();

export function isImageUploadFailure(error: unknown): boolean {
  return typeof error === 'object' && error !== null && uploadFailures.has(error);
}

export const imagesRepository = {
  async upload(file: File): Promise<UploadedImage> {
    try {
      return toUploadedImage(await imagesDatasource.upload(file));
    } catch (error) {
      if (typeof error === 'object' && error !== null) uploadFailures.add(error);
      throw error;
    }
  },

  remove(id: string): Promise<void> {
    return imagesDatasource.remove(id);
  },
};

// Ordem: upload → salvar → (falha do servidor) apagar a imagem enviada. keep omite photo_image_id (undefined).
export async function saveWithPhoto<T>(
  change: PhotoChange,
  save: (photoImageId: string | null | undefined) => Promise<T>,
): Promise<T> {
  if (change.type === 'keep') return save(undefined);
  if (change.type === 'remove') return save(null);
  const image = await imagesRepository.upload(change.file);
  try {
    return await save(image.id);
  } catch (error) {
    if (shouldDeleteOrphan(error)) await imagesRepository.remove(image.id).catch(() => undefined);
    throw error;
  }
}

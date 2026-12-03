import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_BYTES } from '@/data/models/image';

export const IMAGE_TOO_LARGE_MESSAGE = 'A imagem é grande demais. Envie uma imagem de até 10 MB.';
export const UNSUPPORTED_IMAGE_MESSAGE = 'Formato de imagem não suportado. Envie JPEG, PNG ou WebP.';

const accepted: readonly string[] = ACCEPTED_IMAGE_TYPES;

// Checagem local antes do upload; type vazio é aceito (o backend confere os bytes)
export function validateImageFile(file: File): true | string {
  if (file.size > MAX_IMAGE_BYTES) return IMAGE_TOO_LARGE_MESSAGE;
  if (file.type !== '' && !accepted.includes(file.type)) return UNSUPPORTED_IMAGE_MESSAGE;
  return true;
}

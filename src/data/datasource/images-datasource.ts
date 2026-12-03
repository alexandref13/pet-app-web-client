import type { ImageDto } from '@/data/dtos/image-dto';

import { httpClient } from './http-client';

export const UPLOAD_TIMEOUT_MS = 60_000;

export const imagesDatasource = {
  // postForm troca o Content-Type JSON: o navegador escreve o multipart com o boundary
  async upload(file: File): Promise<ImageDto> {
    const form = new FormData();
    form.append('file', file, file.name);
    const response = await httpClient.postForm<ImageDto>('/images', form, { timeout: UPLOAD_TIMEOUT_MS });
    return response.data;
  },

  async remove(id: string): Promise<void> {
    await httpClient.delete(`/images/${encodeURIComponent(id)}`);
  },
};

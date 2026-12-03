import type { MeDto } from '@/data/dtos/me-dto';

import { httpClient } from './http-client';

export const meDatasource = {
  async get(): Promise<MeDto> {
    const response = await httpClient.get<MeDto>('/me');
    return response.data;
  },
};

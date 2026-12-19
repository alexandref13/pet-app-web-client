import { httpClient } from '@/data/datasource/http-client';
import type { MeDto } from '@/data/dtos/me-dto';

import type { UpdateProfileRequestDto } from '../dtos/profile-dto';

// ÚNICO ponto de chamada do PUT /me no site (o tipo exige `phone`). Um novo PUT /me precisa passar por aqui.
export const profileDatasource = {
  async update(dto: UpdateProfileRequestDto): Promise<MeDto> {
    const response = await httpClient.put<MeDto>('/me', dto);
    return response.data;
  },
};

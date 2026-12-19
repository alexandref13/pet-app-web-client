import { httpClient } from '@/data/datasource/http-client';

import type { PetDto, PetRequestDto } from '@/data/dtos/pet-dto';

const PETS_PATH = '/me/pets';

function petPath(id: string): string {
  return `${PETS_PATH}/${encodeURIComponent(id)}`;
}

export const petsDatasource = {
  async list(): Promise<PetDto[]> {
    const response = await httpClient.get<PetDto[]>(PETS_PATH);
    return response.data;
  },

  async get(id: string): Promise<PetDto> {
    const response = await httpClient.get<PetDto>(petPath(id));
    return response.data;
  },

  async create(dto: PetRequestDto): Promise<PetDto> {
    const response = await httpClient.post<PetDto>(PETS_PATH, dto);
    return response.data;
  },

  async update(id: string, dto: PetRequestDto): Promise<PetDto> {
    const response = await httpClient.put<PetDto>(petPath(id), dto);
    return response.data;
  },

  async remove(id: string): Promise<void> {
    await httpClient.delete(petPath(id));
  },
};

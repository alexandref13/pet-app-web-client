import { httpClient } from '@/data/datasource/http-client';

import type { UserAddressDto, UserAddressRequestDto } from '../dtos/address-dto';

const ADDRESSES_PATH = '/me/addresses';

function addressPath(id: string): string {
  return `${ADDRESSES_PATH}/${encodeURIComponent(id)}`;
}

export const addressesDatasource = {
  async list(): Promise<UserAddressDto[]> {
    const response = await httpClient.get<UserAddressDto[]>(ADDRESSES_PATH);
    return response.data;
  },

  async create(dto: UserAddressRequestDto): Promise<UserAddressDto> {
    const response = await httpClient.post<UserAddressDto>(ADDRESSES_PATH, dto);
    return response.data;
  },

  async update(id: string, dto: UserAddressRequestDto): Promise<UserAddressDto> {
    const response = await httpClient.put<UserAddressDto>(addressPath(id), dto);
    return response.data;
  },

  async setDefault(id: string): Promise<void> {
    await httpClient.put(`${addressPath(id)}/default`);
  },

  async remove(id: string): Promise<void> {
    await httpClient.delete(addressPath(id));
  },
};

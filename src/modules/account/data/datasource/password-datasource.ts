import { httpClient } from '@/data/datasource/http-client';
import type { TokenResponseDto } from '@/data/dtos/token-response-dto';

import type { ChangePasswordRequestDto } from '../dtos/profile-dto';

export const passwordDatasource = {
  // 200 = sessão nova (mesmo corpo do login); os refresh tokens antigos são revogados
  async change(dto: ChangePasswordRequestDto): Promise<TokenResponseDto> {
    const response = await httpClient.put<TokenResponseDto>('/me/password', dto);
    return response.data;
  },
};

import type { TokenResponseDto } from '@/data/dtos/token-response-dto';

import { authHttpClient } from './auth-http-client';

export const authDatasource = {
  async refresh(refreshToken: string): Promise<TokenResponseDto> {
    const response = await authHttpClient.post<TokenResponseDto>('/auth/refresh', { refresh_token: refreshToken });
    return response.data;
  },
  async logout(refreshToken: string): Promise<void> {
    await authHttpClient.post('/auth/logout', { refresh_token: refreshToken });
  },
};

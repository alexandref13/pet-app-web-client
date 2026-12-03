import { authDatasource } from '@/data/datasource/auth-datasource';
import type { TokenResponseDto } from '@/data/dtos/token-response-dto';
import type { SessionTokens } from '@/data/models/session-tokens';

export function toSessionTokens(dto: TokenResponseDto): SessionTokens {
  return {
    accessToken: dto.access_token,
    refreshToken: dto.refresh_token,
    expiresInSeconds: dto.expires_in,
    refreshExpiresInSeconds: dto.refresh_expires_in,
  };
}

export const authRepository = {
  async refresh(refreshToken: string): Promise<SessionTokens> {
    return toSessionTokens(await authDatasource.refresh(refreshToken));
  },
  logout(refreshToken: string): Promise<void> {
    return authDatasource.logout(refreshToken);
  },
};

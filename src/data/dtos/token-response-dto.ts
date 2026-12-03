// Corpo de POST /auth/login e POST /auth/refresh
export type TokenResponseDto = {
  access_token: string;
  token_type: string;
  expires_in: number;
  refresh_token: string;
  refresh_expires_in: number;
};

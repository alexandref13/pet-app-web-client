import { httpClient } from '@/data/datasource/http-client';
import type { TokenResponseDto } from '@/data/dtos/token-response-dto';

import type { ConfirmEmailRequestDto, MessageResponseDto, ResendCodeRequestDto } from '../dtos/email-verification-dto';
import type { LoginRequestDto } from '../dtos/login-request-dto';
import type { RegisterUserRequestDto, RegisterUserResponseDto } from '../dtos/register-user-dto';

// Todas são rotas públicas: o http-client não envia Bearer nem tenta refresh no 401
export const authApiDatasource = {
  async login(dto: LoginRequestDto): Promise<TokenResponseDto> {
    const response = await httpClient.post<TokenResponseDto>('/auth/login', dto);
    return response.data;
  },
  async register(dto: RegisterUserRequestDto): Promise<RegisterUserResponseDto> {
    const response = await httpClient.post<RegisterUserResponseDto>('/users', dto);
    return response.data;
  },
  async confirmEmail(dto: ConfirmEmailRequestDto): Promise<void> {
    await httpClient.post('/auth/email-verification/confirm', dto);
  },
  async resendVerificationCode(dto: ResendCodeRequestDto): Promise<MessageResponseDto> {
    const response = await httpClient.post<MessageResponseDto>('/auth/email-verification/resend', dto);
    return response.data;
  },
};

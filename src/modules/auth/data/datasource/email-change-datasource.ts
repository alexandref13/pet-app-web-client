import { httpClient } from '@/data/datasource/http-client';

import type { MessageResponseDto } from '../dtos/email-verification-dto';
import type { ConfirmEmailChangeRequestDto, EmailChangeRequestDto } from '../dtos/email-change-dto';

// Rotas da conta (Bearer): diferente do auth-api-datasource, aqui o http-client autentica e renova a sessão no 401
export const emailChangeDatasource = {
  // 202 igual para e-mail livre ou já cadastrado (não revela se o endereço existe)
  async request(dto: EmailChangeRequestDto): Promise<MessageResponseDto> {
    const response = await httpClient.post<MessageResponseDto>('/me/email-change', dto);
    return response.data;
  },
  // 200 = sessão nova (mesmo corpo do login); todas as sessões anteriores são revogadas. Tipo unknown: o
  // repositório valida o corpo antes de trocar os tokens
  async confirm(dto: ConfirmEmailChangeRequestDto): Promise<unknown> {
    const response = await httpClient.post<unknown>('/me/email-change/confirm', dto);
    return response.data;
  },
  async resend(): Promise<MessageResponseDto> {
    const response = await httpClient.post<MessageResponseDto>('/me/email-change/resend');
    return response.data;
  },
};

import { ApiError, INVALID_RESPONSE } from '@/data/datasource/api-error';
import { UNKNOWN_ERROR_MESSAGE } from '@/data/datasource/to-api-error';
import type { TokenResponseDto } from '@/data/dtos/token-response-dto';
import type { SessionTokens } from '@/data/models/session-tokens';
import { toSessionTokens } from '@/data/repository/auth-repository';
import { sessionRepository } from '@/data/repository/session-repository';

import { emailChangeDatasource } from '../datasource/email-change-datasource';
import type { ConfirmEmailChangeRequestDto, EmailChangeRequestDto } from '../dtos/email-change-dto';
import type { MessageResponseDto } from '../dtos/email-verification-dto';
import type { EmailChangeInput } from '../models/email-change';

// Textos dos 202 do backend (usados se o corpo vier sem `message`)
export const EMAIL_CHANGE_REQUEST_FALLBACK_MESSAGE = 'Se o e-mail estiver disponível, enviaremos um código para ele.';
export const EMAIL_CHANGE_RESEND_FALLBACK_MESSAGE = 'Se houver uma troca de e-mail pendente, enviaremos um novo código.';

// E-mail aparado; a senha vai exatamente como digitada (nunca aparada)
export function toEmailChangeRequestDto(input: EmailChangeInput): EmailChangeRequestDto {
  return { new_email: input.newEmail.trim(), current_password: input.currentPassword };
}

// Código aparado (o servidor não apara) mantendo zeros à esquerda
export function toConfirmEmailChangeRequestDto(code: string): ConfirmEmailChangeRequestDto {
  return { code: code.trim() };
}

function invalidResponse(): ApiError {
  return new ApiError({ status: null, code: INVALID_RESPONSE, message: UNKNOWN_ERROR_MESSAGE });
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value !== '';
}

function isPositiveNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

// Falha fechado ANTES de trocar a sessão: depois do 200 os tokens antigos já morreram, então um corpo inválido não
// pode chegar ao storage (a aba ficaria sem sessão utilizável)
export function toConfirmedSessionTokens(dto: unknown): SessionTokens {
  if (typeof dto !== 'object' || dto === null) throw invalidResponse();
  const body = dto as Record<string, unknown>;
  if (!isNonEmptyString(body.access_token) || !isNonEmptyString(body.refresh_token)) throw invalidResponse();
  if (!isPositiveNumber(body.expires_in) || !isPositiveNumber(body.refresh_expires_in)) throw invalidResponse();
  return toSessionTokens(body as TokenResponseDto);
}

function messageOr(dto: MessageResponseDto | undefined, fallback: string): string {
  return typeof dto?.message === 'string' && dto.message ? dto.message : fallback;
}

export const emailChangeRepository = {
  async request(input: EmailChangeInput): Promise<string> {
    return messageOr(await emailChangeDatasource.request(toEmailChangeRequestDto(input)), EMAIL_CHANGE_REQUEST_FALLBACK_MESSAGE);
  },
  // O backend revoga todas as sessões e devolve um par novo: a sessão passa a usá-lo aqui mesmo (sem sair, sem
  // splash; o status segue "authenticated"). Devolve void: os tokens nunca chegam ao cache de mutations.
  async confirm(code: string): Promise<void> {
    const tokens = toConfirmedSessionTokens(await emailChangeDatasource.confirm(toConfirmEmailChangeRequestDto(code)));
    await sessionRepository.startSession(tokens);
  },
  async resend(): Promise<string> {
    return messageOr(await emailChangeDatasource.resend(), EMAIL_CHANGE_RESEND_FALLBACK_MESSAGE);
  },
};

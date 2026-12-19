import { ApiError, INVALID_RESPONSE } from '@/data/datasource/api-error';
import { UNKNOWN_ERROR_MESSAGE } from '@/data/datasource/to-api-error';
import type { SessionTokens } from '@/data/models/session-tokens';
import { toSessionTokens } from '@/data/repository/auth-repository';

import { authApiDatasource } from '../datasource/auth-api-datasource';
import type { ConfirmEmailRequestDto, MessageResponseDto } from '../dtos/email-verification-dto';
import type { LoginRequestDto } from '../dtos/login-request-dto';
import type { ConfirmPasswordResetRequestDto } from '../dtos/password-reset-dto';
import type { RegisterUserRequestDto } from '../dtos/register-user-dto';
import type { LoginInput } from '../models/login-input';
import type { ConfirmPasswordResetInput, ResetGrant } from '../models/password-reset';
import type { RegisterInput } from '../models/register-input';
import type { VerificationCodeInput } from '../models/verification-code';

// Textos dos 202 do backend (usados se o corpo vier sem `message`)
export const RESEND_CODE_FALLBACK_MESSAGE = 'Se o e-mail estiver cadastrado e ainda não confirmado, enviaremos um novo código.';
export const PASSWORD_RESET_FALLBACK_MESSAGE = 'Se o e-mail estiver cadastrado, enviaremos um código para redefinir a senha.';

const MS_PER_SECOND = 1000;

// E-mail sem espaços nas pontas; a senha vai exatamente como digitada
export function toLoginRequestDto({ email, password }: LoginInput): LoginRequestDto {
  return { email: email.trim(), password };
}

export function toRegisterUserDto(input: RegisterInput): RegisterUserRequestDto {
  return {
    name: input.name,
    email: input.email,
    phone: input.phone,
    password: input.password,
    birth_date: input.birthDate,
    address: input.address && {
      zip_code: input.address.zipCode,
      street: input.address.street,
      number: input.address.number,
      complement: input.address.complement,
      neighborhood: input.address.neighborhood,
      city: input.address.city,
      state: input.address.state,
    },
  };
}

// E-mail aparado; código aparado (o servidor não apara) mantendo zeros à esquerda
export function toCodeRequestDto(input: VerificationCodeInput): ConfirmEmailRequestDto {
  return { email: input.email.trim(), code: input.code.trim() };
}

function invalidResponse(): ApiError {
  return new ApiError({ status: null, code: INVALID_RESPONSE, message: UNKNOWN_ERROR_MESSAGE });
}

// Falha fechado: sem token utilizável ou sem validade positiva, não há como seguir para a nova senha
export function toResetGrant(dto: unknown, now: number): ResetGrant {
  if (typeof dto !== 'object' || dto === null) throw invalidResponse();
  const { reset_token: resetToken, expires_in: expiresIn } = dto as Record<string, unknown>;
  if (typeof resetToken !== 'string' || resetToken === '') throw invalidResponse();
  if (typeof expiresIn !== 'number' || !Number.isFinite(expiresIn) || expiresIn <= 0) throw invalidResponse();
  return { resetToken, expiresAt: now + expiresIn * MS_PER_SECOND };
}

// Token como recebido; senhas exatamente como digitadas (nunca aparadas)
export function toConfirmPasswordResetDto(input: ConfirmPasswordResetInput): ConfirmPasswordResetRequestDto {
  return {
    reset_token: input.resetToken,
    new_password: input.newPassword,
    new_password_confirmation: input.newPasswordConfirmation,
  };
}

function messageOr(dto: MessageResponseDto | undefined, fallback: string): string {
  return typeof dto?.message === 'string' && dto.message ? dto.message : fallback;
}

export const authApiRepository = {
  async login(input: LoginInput): Promise<SessionTokens> {
    return toSessionTokens(await authApiDatasource.login(toLoginRequestDto(input)));
  },
  // O 202 sempre devolve a mesma mensagem genérica: ignorada
  async register(input: RegisterInput): Promise<void> {
    await authApiDatasource.register(toRegisterUserDto(input));
  },
  confirmEmail(input: VerificationCodeInput): Promise<void> {
    return authApiDatasource.confirmEmail(toCodeRequestDto(input));
  },
  async resendVerificationCode(email: string): Promise<string> {
    return messageOr(await authApiDatasource.resendVerificationCode({ email: email.trim() }), RESEND_CODE_FALLBACK_MESSAGE);
  },
  // 202 igual para qualquer e-mail (não revela se a conta existe)
  async requestPasswordReset(email: string): Promise<string> {
    return messageOr(await authApiDatasource.requestPasswordReset({ email: email.trim() }), PASSWORD_RESET_FALLBACK_MESSAGE);
  },
  // A validade conta a partir da resposta (expires_in em segundos)
  async verifyResetCode(input: VerificationCodeInput): Promise<ResetGrant> {
    const dto = await authApiDatasource.verifyResetCode(toCodeRequestDto(input));
    return toResetGrant(dto, Date.now());
  },
  confirmPasswordReset(input: ConfirmPasswordResetInput): Promise<void> {
    return authApiDatasource.confirmPasswordReset(toConfirmPasswordResetDto(input));
  },
};

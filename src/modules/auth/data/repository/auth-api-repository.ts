import type { SessionTokens } from '@/data/models/session-tokens';
import { toSessionTokens } from '@/data/repository/auth-repository';

import { authApiDatasource } from '../datasource/auth-api-datasource';
import type { ConfirmEmailRequestDto, MessageResponseDto } from '../dtos/email-verification-dto';
import type { LoginRequestDto } from '../dtos/login-request-dto';
import type { RegisterUserRequestDto } from '../dtos/register-user-dto';
import type { LoginInput } from '../models/login-input';
import type { RegisterInput } from '../models/register-input';
import type { VerificationCodeInput } from '../models/verification-code';

// Texto do 202 do backend (usado se o corpo vier sem `message`)
export const RESEND_CODE_FALLBACK_MESSAGE = 'Se o e-mail estiver cadastrado e ainda não confirmado, enviaremos um novo código.';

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
};

import { authApiDatasource } from '@/modules/auth/data/datasource/auth-api-datasource';
import {
  authApiRepository,
  PASSWORD_RESET_FALLBACK_MESSAGE,
  RESEND_CODE_FALLBACK_MESSAGE,
  toCodeRequestDto,
  toConfirmPasswordResetDto,
  toResetGrant,
  toLoginRequestDto,
  toRegisterUserDto,
} from '@/modules/auth/data/repository/auth-api-repository';
import { tokenResponseDto } from '@/test/support/session';

vi.mock('@/modules/auth/data/datasource/auth-api-datasource');

describe('authApiRepository', () => {
  it('toLoginRequestDto deve aparar so o e-mail', () => {
    expect(toLoginRequestDto({ email: '  a@b.co ', password: '  senha 1  ' })).toEqual({
      email: 'a@b.co',
      password: '  senha 1  ',
    });
  });

  it('login deve mapear a resposta para SessionTokens', async () => {
    vi.mocked(authApiDatasource.login).mockResolvedValue(tokenResponseDto);

    await expect(authApiRepository.login({ email: ' a@b.co', password: 'x' })).resolves.toEqual({
      accessToken: 'access-1',
      refreshToken: 'refresh-1',
      expiresInSeconds: 900,
      refreshExpiresInSeconds: 2_592_000,
    });
    expect(authApiDatasource.login).toHaveBeenCalledWith({ email: 'a@b.co', password: 'x' });
  });
});

describe('authApiRepository (cadastro e confirmacao de e-mail)', () => {
  const input = {
    name: 'Ana Souza',
    email: 'ana@petapp.local',
    phone: '11987654321',
    password: 'senha-123',
    birthDate: '1990-05-20',
    address: {
      zipCode: '01001000',
      street: 'Rua A',
      number: '1',
      complement: null,
      neighborhood: 'Centro',
      city: 'São Paulo',
      state: 'SP',
    },
  };

  it('toRegisterUserDto deve converter para snake_case', () => {
    expect(toRegisterUserDto(input)).toEqual({
      name: 'Ana Souza',
      email: 'ana@petapp.local',
      phone: '11987654321',
      password: 'senha-123',
      birth_date: '1990-05-20',
      address: {
        zip_code: '01001000',
        street: 'Rua A',
        number: '1',
        complement: null,
        neighborhood: 'Centro',
        city: 'São Paulo',
        state: 'SP',
      },
    });
    expect(toRegisterUserDto({ ...input, address: null }).address).toBeNull();
  });

  it('register ignora a mensagem generica do 202', async () => {
    vi.mocked(authApiDatasource.register).mockResolvedValue({ message: 'x' });

    await expect(authApiRepository.register(input)).resolves.toBeUndefined();
    expect(authApiDatasource.register).toHaveBeenCalledWith(toRegisterUserDto(input));
  });

  it('toCodeRequestDto apara e-mail e codigo mantendo zeros a esquerda', () => {
    expect(toCodeRequestDto({ email: ' a@b.co ', code: ' 012345 ' })).toEqual({ email: 'a@b.co', code: '012345' });
  });

  it('resendVerificationCode devolve a mensagem do servidor ou o texto padrao', async () => {
    vi.mocked(authApiDatasource.resendVerificationCode).mockResolvedValueOnce({ message: 'Enviamos.' });
    await expect(authApiRepository.resendVerificationCode(' a@b.co ')).resolves.toBe('Enviamos.');
    expect(authApiDatasource.resendVerificationCode).toHaveBeenCalledWith({ email: 'a@b.co' });

    vi.mocked(authApiDatasource.resendVerificationCode).mockResolvedValueOnce({ message: '' });
    await expect(authApiRepository.resendVerificationCode('a@b.co')).resolves.toBe(RESEND_CODE_FALLBACK_MESSAGE);
  });
});

describe('authApiRepository (redefinir senha)', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('requestPasswordReset apara o e-mail e devolve a mensagem do 202 ou o texto padrao', async () => {
    vi.mocked(authApiDatasource.requestPasswordReset).mockResolvedValueOnce({ message: 'Enviamos.' });
    await expect(authApiRepository.requestPasswordReset(' a@b.co ')).resolves.toBe('Enviamos.');
    expect(authApiDatasource.requestPasswordReset).toHaveBeenCalledWith({ email: 'a@b.co' });

    vi.mocked(authApiDatasource.requestPasswordReset).mockResolvedValueOnce(undefined as never);
    await expect(authApiRepository.requestPasswordReset('a@b.co')).resolves.toBe(PASSWORD_RESET_FALLBACK_MESSAGE);
  });

  it('toResetGrant calcula expiresAt = agora + expires_in em ms', () => {
    expect(toResetGrant({ reset_token: 'token-1', expires_in: 600 }, 1_000)).toEqual({
      resetToken: 'token-1',
      expiresAt: 601_000,
    });
  });

  it.each([
    ['corpo nulo', null],
    ['corpo texto', 'x'],
    ['sem token', { expires_in: 600 }],
    ['token vazio', { reset_token: '', expires_in: 600 }],
    ['token nao texto', { reset_token: 1, expires_in: 600 }],
    ['sem validade', { reset_token: 'token-1' }],
    ['validade zero', { reset_token: 'token-1', expires_in: 0 }],
    ['validade negativa', { reset_token: 'token-1', expires_in: -1 }],
    ['validade texto', { reset_token: 'token-1', expires_in: '600' }],
  ])('toResetGrant falha fechado (%s)', (_case, dto) => {
    expect(() => toResetGrant(dto, 0)).toThrow(expect.objectContaining({ code: 'INVALID_RESPONSE' }));
  });

  it('verifyResetCode apara e-mail e codigo e conta a validade a partir da resposta', async () => {
    vi.useFakeTimers({ now: 5_000, toFake: ['Date'] });
    vi.mocked(authApiDatasource.verifyResetCode).mockResolvedValue({ reset_token: 'token-1', expires_in: 600 });

    await expect(authApiRepository.verifyResetCode({ email: ' a@b.co ', code: ' 012345 ' })).resolves.toEqual({
      resetToken: 'token-1',
      expiresAt: 605_000,
    });
    expect(authApiDatasource.verifyResetCode).toHaveBeenCalledWith({ email: 'a@b.co', code: '012345' });
  });

  it('confirmPasswordReset envia o token como recebido e as senhas sem aparar', async () => {
    vi.mocked(authApiDatasource.confirmPasswordReset).mockResolvedValue();
    const input = { resetToken: 'token-1', newPassword: ' nova 1 ', newPasswordConfirmation: ' nova 1 ' };

    await authApiRepository.confirmPasswordReset(input);

    expect(toConfirmPasswordResetDto(input)).toEqual({
      reset_token: 'token-1',
      new_password: ' nova 1 ',
      new_password_confirmation: ' nova 1 ',
    });
    expect(authApiDatasource.confirmPasswordReset).toHaveBeenCalledWith(toConfirmPasswordResetDto(input));
  });
});

import { authApiDatasource } from '@/modules/auth/data/datasource/auth-api-datasource';
import {
  authApiRepository,
  RESEND_CODE_FALLBACK_MESSAGE,
  toCodeRequestDto,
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

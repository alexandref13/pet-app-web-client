import { INVALID_RESPONSE } from '@/data/datasource/api-error';
import { tokenStorage } from '@/data/datasource/token-storage';
import { sessionRepository } from '@/data/repository/session-repository';
import { emailChangeDatasource } from '@/modules/auth/data/datasource/email-change-datasource';
import {
  EMAIL_CHANGE_REQUEST_FALLBACK_MESSAGE,
  EMAIL_CHANGE_RESEND_FALLBACK_MESSAGE,
  emailChangeRepository,
} from '@/modules/auth/data/repository/email-change-repository';
import { useSessionStore } from '@/store/use-session-store';
import { resetSession, tokenResponseDto } from '@/test/support/session';

vi.mock('@/modules/auth/data/datasource/email-change-datasource');

const NEW_TOKENS = {
  ...tokenResponseDto,
  access_token: 'eyJhbGciOiJIUzI1NiJ9.novo.assinatura',
  refresh_token: 'kq9Zt0J3m2v6l8YbQe1wR4xTn7cPsHa5UuGdFiOjK2M',
};

describe('emailChangeRepository', () => {
  beforeEach(async () => {
    await resetSession();
    useSessionStore.getState().setSession('access-1');
    await tokenStorage.saveRefreshToken('refresh-1');
  });

  it('request: e-mail aparado, senha exatamente como digitada; devolve a mensagem do 202', async () => {
    vi.mocked(emailChangeDatasource.request).mockResolvedValue({ message: 'Se o e-mail estiver disponível, enviaremos.' });

    await expect(
      emailChangeRepository.request({ newEmail: '  nova@petapp.local  ', currentPassword: ' senha 1 ' }),
    ).resolves.toBe('Se o e-mail estiver disponível, enviaremos.');
    expect(emailChangeDatasource.request).toHaveBeenCalledWith({
      new_email: 'nova@petapp.local',
      current_password: ' senha 1 ',
    });
  });

  it.each([undefined, {}, { message: '' }])('202 sem mensagem (%j) usa o texto do contrato', async (body) => {
    vi.mocked(emailChangeDatasource.request).mockResolvedValue(body as never);
    vi.mocked(emailChangeDatasource.resend).mockResolvedValue(body as never);

    await expect(emailChangeRepository.request({ newEmail: 'a@b.co', currentPassword: 'x' })).resolves.toBe(
      EMAIL_CHANGE_REQUEST_FALLBACK_MESSAGE,
    );
    await expect(emailChangeRepository.resend()).resolves.toBe(EMAIL_CHANGE_RESEND_FALLBACK_MESSAGE);
  });

  it('confirm: codigo aparado (zeros a esquerda ficam), sessao nova com os tokens devolvidos e resolve void', async () => {
    vi.mocked(emailChangeDatasource.confirm).mockResolvedValue(NEW_TOKENS);
    const statuses: string[] = [];
    const unsubscribe = useSessionStore.subscribe((state) => statuses.push(state.status));

    await expect(emailChangeRepository.confirm(' 012345 ')).resolves.toBeUndefined();
    unsubscribe();

    expect(emailChangeDatasource.confirm).toHaveBeenCalledWith({ code: '012345' });
    expect(useSessionStore.getState()).toMatchObject({ status: 'authenticated', accessToken: NEW_TOKENS.access_token });
    expect(await tokenStorage.getRefreshToken()).toBe(NEW_TOKENS.refresh_token);
    // Nunca passou por "sem sessão" (nada de splash nem de limpeza do cache)
    expect(statuses.every((status) => status === 'authenticated')).toBe(true);
  });

  it.each([
    ['null', null],
    ['texto', 'ok'],
    ['sem access_token', { ...NEW_TOKENS, access_token: undefined }],
    ['access_token vazio', { ...NEW_TOKENS, access_token: '' }],
    ['sem refresh_token', { ...NEW_TOKENS, refresh_token: undefined }],
    ['refresh_token numero', { ...NEW_TOKENS, refresh_token: 42 }],
    ['expires_in invalido', { ...NEW_TOKENS, expires_in: 'x' }],
    ['refresh_expires_in zero', { ...NEW_TOKENS, refresh_expires_in: 0 }],
  ])('confirm com corpo invalido (%s): INVALID_RESPONSE e a sessao atual fica intacta', async (_, body) => {
    vi.mocked(emailChangeDatasource.confirm).mockResolvedValue(body);
    const startSession = vi.spyOn(sessionRepository, 'startSession');

    await expect(emailChangeRepository.confirm('123456')).rejects.toMatchObject({ code: INVALID_RESPONSE });

    expect(startSession).not.toHaveBeenCalled();
    expect(useSessionStore.getState()).toMatchObject({ status: 'authenticated', accessToken: 'access-1' });
    expect(await tokenStorage.getRefreshToken()).toBe('refresh-1');
    startSession.mockRestore();
  });

  it('erro do confirm: a sessao atual continua como estava', async () => {
    vi.mocked(emailChangeDatasource.confirm).mockRejectedValue(new Error('x'));

    await expect(emailChangeRepository.confirm('123456')).rejects.toThrow('x');
    expect(useSessionStore.getState()).toMatchObject({ status: 'authenticated', accessToken: 'access-1' });
    expect(await tokenStorage.getRefreshToken()).toBe('refresh-1');
  });
});

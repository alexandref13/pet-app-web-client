import { passwordDatasource } from '@/modules/account/data/datasource/password-datasource';
import { passwordRepository } from '@/modules/account/data/repository/password-repository';
import { tokenStorage } from '@/data/datasource/token-storage';
import { useSessionStore } from '@/store/use-session-store';
import { resetSession, tokenResponseDto } from '@/test/support/session';

vi.mock('@/modules/account/data/datasource/password-datasource');

const NEW_TOKENS = { ...tokenResponseDto, access_token: 'access-2', refresh_token: 'refresh-2' };

describe('passwordRepository', () => {
  beforeEach(async () => {
    await resetSession();
    useSessionStore.getState().setSession('access-1');
    await tokenStorage.saveRefreshToken('refresh-1');
  });

  it('manda as senhas exatamente como digitadas e inicia a sessao nova com os tokens devolvidos (sem sair)', async () => {
    vi.mocked(passwordDatasource.change).mockResolvedValue(NEW_TOKENS);
    const statuses: string[] = [];
    const unsubscribe = useSessionStore.subscribe((state) => statuses.push(state.status));

    const result = await passwordRepository.change({
      currentPassword: ' atual ',
      newPassword: ' nova-123 ',
      newPasswordConfirmation: ' nova-123 ',
    });
    unsubscribe();

    expect(result).toBeUndefined();
    expect(passwordDatasource.change).toHaveBeenCalledWith({
      current_password: ' atual ',
      new_password: ' nova-123 ',
      new_password_confirmation: ' nova-123 ',
    });
    expect(useSessionStore.getState()).toMatchObject({ status: 'authenticated', accessToken: 'access-2' });
    expect(await tokenStorage.getRefreshToken()).toBe('refresh-2');
    // Nunca passou por "sem sessão" (nada de splash nem de limpeza do cache)
    expect(statuses.every((status) => status === 'authenticated')).toBe(true);
  });

  it('erro: a sessao atual continua como estava', async () => {
    vi.mocked(passwordDatasource.change).mockRejectedValue(new Error('x'));

    await expect(
      passwordRepository.change({ currentPassword: 'a', newPassword: 'b', newPasswordConfirmation: 'b' }),
    ).rejects.toThrow('x');
    expect(useSessionStore.getState()).toMatchObject({ status: 'authenticated', accessToken: 'access-1' });
    expect(await tokenStorage.getRefreshToken()).toBe('refresh-1');
  });
});

import { ApiError, INVALID_REFRESH_TOKEN, NETWORK_ERROR } from '@/data/datasource/api-error';
import { REFRESH_TOKEN_KEY, tokenStorage } from '@/data/datasource/token-storage';
import { authDatasource } from '@/data/datasource/auth-datasource';
import { isSessionRejected, sessionRepository, SESSION_EXPIRED_MESSAGE } from '@/data/repository/session-repository';
import { useSessionStore } from '@/store/use-session-store';
import { resetSession, tokenResponseDto } from '@/test/support/session';

vi.mock('@/data/datasource/auth-datasource');

const rotatedDto = { ...tokenResponseDto, access_token: 'access-2', refresh_token: 'refresh-2' };

function apiError(status: number | null, code: string): ApiError {
  return new ApiError({ status, code, message: 'erro' });
}

describe('sessionRepository', () => {
  beforeEach(async () => {
    await resetSession();
  });

  describe('startSession', () => {
    it('deve guardar o refresh no token-storage, manter o access token so em memoria e nao logar', async () => {
      const logSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);

      await sessionRepository.startSession({
        accessToken: 'a1',
        refreshToken: 'r1',
        expiresInSeconds: 900,
        refreshExpiresInSeconds: 100,
      });

      expect(await tokenStorage.getRefreshToken()).toBe('r1');
      expect(useSessionStore.getState()).toMatchObject({ status: 'authenticated', accessToken: 'a1' });
      const storedValues = Array.from({ length: localStorage.length }, (_, i) => localStorage.getItem(localStorage.key(i) ?? ''));
      expect(storedValues).not.toContain('a1');
      expect(logSpy).not.toHaveBeenCalled();
      logSpy.mockRestore();
    });
  });

  describe('refreshSession', () => {
    it('deve salvar o novo refresh token e atualizar a store', async () => {
      await tokenStorage.saveRefreshToken('refresh-1');
      vi.mocked(authDatasource.refresh).mockResolvedValue(rotatedDto);

      await sessionRepository.refreshSession();

      expect(authDatasource.refresh).toHaveBeenCalledWith('refresh-1');
      expect(await tokenStorage.getRefreshToken()).toBe('refresh-2');
      expect(useSessionStore.getState()).toMatchObject({ status: 'authenticated', accessToken: 'access-2' });
    });

    it('deve fazer um unico refresh para chamadas simultaneas e outro depois de terminar', async () => {
      await tokenStorage.saveRefreshToken('refresh-1');
      vi.mocked(authDatasource.refresh).mockResolvedValue(rotatedDto);

      await Promise.all([
        sessionRepository.refreshSession(),
        sessionRepository.refreshSession(),
        sessionRepository.refreshSession(),
      ]);
      expect(authDatasource.refresh).toHaveBeenCalledTimes(1);

      await sessionRepository.refreshSession();
      expect(authDatasource.refresh).toHaveBeenCalledTimes(2);
    });

    it('deve limpar a sessao quando o refresh e rejeitado', async () => {
      await tokenStorage.saveRefreshToken('refresh-1');
      useSessionStore.getState().setSession('old');
      const rejection = apiError(401, INVALID_REFRESH_TOKEN);
      vi.mocked(authDatasource.refresh).mockRejectedValue(rejection);

      await expect(sessionRepository.refreshSession()).rejects.toBe(rejection);

      expect(await tokenStorage.getRefreshToken()).toBeNull();
      expect(useSessionStore.getState().status).toBe('unauthenticated');
    });

    it.each([
      ['NETWORK_ERROR', null, NETWORK_ERROR],
      ['429', 429, 'TOO_MANY_REQUESTS'],
      ['503', 503, 'HTTP_503'],
    ])('deve manter o token em falha transitoria (%s)', async (_name, status, code) => {
      await tokenStorage.saveRefreshToken('refresh-1');
      useSessionStore.getState().setSession('old');
      const failure = apiError(status, code);
      vi.mocked(authDatasource.refresh).mockRejectedValue(failure);

      await expect(sessionRepository.refreshSession()).rejects.toBe(failure);

      expect(await tokenStorage.getRefreshToken()).toBe('refresh-1');
      expect(useSessionStore.getState()).toMatchObject({ status: 'authenticated', accessToken: 'old' });
    });

    it('deve rejeitar sem chamar a rede quando nao ha refresh token', async () => {
      await expect(sessionRepository.refreshSession()).rejects.toMatchObject({
        status: 401,
        code: INVALID_REFRESH_TOKEN,
        message: SESSION_EXPIRED_MESSAGE,
      });

      expect(authDatasource.refresh).not.toHaveBeenCalled();
      expect(useSessionStore.getState().status).toBe('unauthenticated');
    });

    it('deve descartar o resultado se a sessao terminou durante o refresh', async () => {
      await tokenStorage.saveRefreshToken('refresh-1');
      let resolveRefresh: (value: typeof rotatedDto) => void = () => undefined;
      vi.mocked(authDatasource.refresh).mockReturnValue(
        new Promise((resolve) => {
          resolveRefresh = resolve;
        }),
      );

      const pending = sessionRepository.refreshSession();
      const assertion = expect(pending).rejects.toMatchObject({ code: INVALID_REFRESH_TOKEN });
      await new Promise((resolve) => setTimeout(resolve, 0));
      await sessionRepository.clearLocalSession();
      resolveRefresh(rotatedDto);
      await assertion;

      expect(await tokenStorage.getRefreshToken()).toBeNull();
      expect(useSessionStore.getState()).toMatchObject({ status: 'unauthenticated', accessToken: null });
    });
  });

  describe('startSession durante refresh em andamento', () => {
    it('deve manter a sessao nova quando o refresh antigo termina depois', async () => {
      await tokenStorage.saveRefreshToken('refresh-1');
      let resolveRefresh: (value: typeof rotatedDto) => void = () => undefined;
      vi.mocked(authDatasource.refresh).mockReturnValue(
        new Promise((resolve) => {
          resolveRefresh = resolve;
        }),
      );

      const pending = sessionRepository.refreshSession();
      const assertion = expect(pending).rejects.toMatchObject({ code: INVALID_REFRESH_TOKEN });
      await new Promise((resolve) => setTimeout(resolve, 0));
      await sessionRepository.startSession({
        accessToken: 'new-access',
        refreshToken: 'new-refresh',
        expiresInSeconds: 900,
        refreshExpiresInSeconds: 100,
      });
      resolveRefresh(rotatedDto);
      await assertion;

      expect(await tokenStorage.getRefreshToken()).toBe('new-refresh');
      expect(useSessionStore.getState()).toMatchObject({ status: 'authenticated', accessToken: 'new-access' });
    });
  });

  describe('restoreSession', () => {
    it('deve ficar nao autenticada sem token e sem chamar a rede', async () => {
      await sessionRepository.restoreSession();

      expect(useSessionStore.getState().status).toBe('unauthenticated');
      expect(authDatasource.refresh).not.toHaveBeenCalled();
    });

    it('deve autenticar com refresh valido', async () => {
      await tokenStorage.saveRefreshToken('refresh-1');
      vi.mocked(authDatasource.refresh).mockResolvedValue(rotatedDto);

      await sessionRepository.restoreSession();

      expect(useSessionStore.getState()).toMatchObject({ status: 'authenticated', accessToken: 'access-2' });
    });

    it('deve resolver e ficar nao autenticada quando o refresh e rejeitado', async () => {
      await tokenStorage.saveRefreshToken('refresh-1');
      vi.mocked(authDatasource.refresh).mockRejectedValue(apiError(401, INVALID_REFRESH_TOKEN));

      await expect(sessionRepository.restoreSession()).resolves.toBeUndefined();

      expect(useSessionStore.getState().status).toBe('unauthenticated');
      expect(await tokenStorage.getRefreshToken()).toBeNull();
    });

    it('deve rejeitar em falha transitoria mantendo status unknown e o token', async () => {
      await tokenStorage.saveRefreshToken('refresh-1');
      vi.mocked(authDatasource.refresh).mockRejectedValue(apiError(null, NETWORK_ERROR));

      await expect(sessionRepository.restoreSession()).rejects.toMatchObject({ code: NETWORK_ERROR });

      expect(useSessionStore.getState().status).toBe('unknown');
      expect(await tokenStorage.getRefreshToken()).toBe('refresh-1');
    });
  });

  describe('signOut', () => {
    it('deve limpar a sessao local e chamar o logout uma vez', async () => {
      await tokenStorage.saveRefreshToken('refresh-1');
      useSessionStore.getState().setSession('a');
      vi.mocked(authDatasource.logout).mockResolvedValue();

      await sessionRepository.signOut();

      expect(authDatasource.logout).toHaveBeenCalledTimes(1);
      expect(authDatasource.logout).toHaveBeenCalledWith('refresh-1');
      expect(await tokenStorage.getRefreshToken()).toBeNull();
      expect(useSessionStore.getState().status).toBe('unauthenticated');
    });

    it('nao deve lancar nem restaurar a sessao se o logout falhar', async () => {
      await tokenStorage.saveRefreshToken('refresh-1');
      useSessionStore.getState().setSession('a');
      vi.mocked(authDatasource.logout).mockRejectedValue(apiError(503, 'HTTP_503'));

      await expect(sessionRepository.signOut()).resolves.toBeUndefined();

      expect(useSessionStore.getState().status).toBe('unauthenticated');
      expect(await tokenStorage.getRefreshToken()).toBeNull();
    });

    it('nao deve chamar o logout sem refresh token guardado', async () => {
      await sessionRepository.signOut();

      expect(authDatasource.logout).not.toHaveBeenCalled();
      expect(useSessionStore.getState().status).toBe('unauthenticated');
    });
  });

  describe('isSessionRejected', () => {
    it.each([
      [apiError(400, 'X'), true],
      [apiError(401, 'X'), true],
      [apiError(422, 'X'), true],
      [apiError(null, NETWORK_ERROR), false],
      [apiError(429, 'X'), false],
      [apiError(500, 'X'), false],
      [new Error('x'), false],
    ])('deve classificar %p como %p', (error, expected) => {
      expect(isSessionRejected(error)).toBe(expected);
    });
  });

  describe('fim de sessao com motivo e sincronizacao entre abas', () => {
    function setLocks(request: (name: string, options: unknown, callback: () => Promise<unknown>) => Promise<unknown>) {
      Object.defineProperty(navigator, 'locks', { configurable: true, value: { request } });
    }

    afterEach(() => {
      Reflect.deleteProperty(navigator, 'locks');
    });

    it('deve marcar o motivo expired quando o refresh e rejeitado', async () => {
      await tokenStorage.saveRefreshToken('refresh-1');
      useSessionStore.getState().setSession('old');
      vi.mocked(authDatasource.refresh).mockRejectedValue(apiError(401, INVALID_REFRESH_TOKEN));

      await expect(sessionRepository.refreshSession()).rejects.toBeDefined();

      expect(useSessionStore.getState()).toMatchObject({ status: 'unauthenticated', endReason: 'expired' });
    });

    it('deve manter outro token guardado por outra aba quando o refresh enviado e rejeitado', async () => {
      await tokenStorage.saveRefreshToken('refresh-1');
      useSessionStore.getState().setSession('old');
      vi.mocked(authDatasource.refresh).mockImplementation(async () => {
        await tokenStorage.saveRefreshToken('refresh-login-outra-aba');
        throw apiError(401, INVALID_REFRESH_TOKEN);
      });

      await expect(sessionRepository.refreshSession()).rejects.toBeDefined();

      expect(await tokenStorage.getRefreshToken()).toBe('refresh-login-outra-aba');
    });

    it('deve ler o refresh token na hora do lock (rotacionado por outra aba)', async () => {
      await tokenStorage.saveRefreshToken('refresh-1');
      vi.mocked(authDatasource.refresh).mockResolvedValue({ ...rotatedDto, refresh_token: 'refresh-3' });
      setLocks(async (_name, _options, callback) => {
        await tokenStorage.saveRefreshToken('refresh-2');
        return callback();
      });

      await sessionRepository.refreshSession();

      expect(authDatasource.refresh).toHaveBeenCalledExactlyOnceWith('refresh-2');
      expect(await tokenStorage.getRefreshToken()).toBe('refresh-3');
    });

    it('nao deve chamar a rede se a sessao terminou enquanto esperava o lock', async () => {
      await tokenStorage.saveRefreshToken('refresh-1');
      useSessionStore.getState().setSession('old');
      setLocks(async (_name, _options, callback) => {
        sessionRepository.handleExternalTokenChange('removed');
        return callback();
      });

      await expect(sessionRepository.refreshSession()).rejects.toMatchObject({ code: INVALID_REFRESH_TOKEN });

      expect(authDatasource.refresh).not.toHaveBeenCalled();
    });

    it('signOut deve limpar a memoria com o motivo antes do lock e depois o storage', async () => {
      await tokenStorage.saveRefreshToken('refresh-1');
      useSessionStore.getState().setSession('a');
      vi.mocked(authDatasource.logout).mockResolvedValue();
      let stateInsideLock: unknown;
      setLocks(async (_name, _options, callback) => {
        stateInsideLock = { ...useSessionStore.getState(), stored: await tokenStorage.getRefreshToken() };
        return callback();
      });

      await sessionRepository.signOut('expired');

      expect(stateInsideLock).toMatchObject({ status: 'unauthenticated', endReason: 'expired', stored: 'refresh-1' });
      expect(await tokenStorage.getRefreshToken()).toBeNull();
      expect(authDatasource.logout).toHaveBeenCalledExactlyOnceWith('refresh-1');
    });

    it('signOut deve enviar ao logout o token rotacionado por um refresh em andamento em outra aba', async () => {
      await tokenStorage.saveRefreshToken('refresh-1');
      useSessionStore.getState().setSession('a');
      vi.mocked(authDatasource.logout).mockResolvedValue();
      setLocks(async (_name, _options, callback) => {
        await tokenStorage.saveRefreshToken('refresh-2');
        return callback();
      });

      await sessionRepository.signOut();

      expect(authDatasource.logout).toHaveBeenCalledExactlyOnceWith('refresh-2');
      expect(await tokenStorage.getRefreshToken()).toBeNull();
    });

    it('signOut deve limpar sem o lock e chamar o logout se o lock falhar, sem lancar', async () => {
      await tokenStorage.saveRefreshToken('refresh-1');
      useSessionStore.getState().setSession('a');
      vi.mocked(authDatasource.logout).mockResolvedValue();
      setLocks(async () => {
        throw new Error('lock indisponivel');
      });

      await expect(sessionRepository.signOut()).resolves.toBeUndefined();

      expect(await tokenStorage.getRefreshToken()).toBeNull();
      expect(authDatasource.logout).toHaveBeenCalledExactlyOnceWith('refresh-1');
    });

    describe('handleExternalTokenChange', () => {
      it('removed autenticada: encerra so a memoria, sem rede e sem mexer no storage', async () => {
        useSessionStore.getState().setSession('a');

        sessionRepository.handleExternalTokenChange('removed');

        expect(useSessionStore.getState()).toMatchObject({ status: 'unauthenticated', endReason: null });
        expect(authDatasource.refresh).not.toHaveBeenCalled();
        expect(authDatasource.logout).not.toHaveBeenCalled();
      });

      it('removed desautenticada: nao muda nada', () => {
        useSessionStore.getState().clearSession('expired');

        sessionRepository.handleExternalTokenChange('removed');

        expect(useSessionStore.getState().endReason).toBe('expired');
      });

      it('added desautenticada: restaura a sessao com o token guardado', async () => {
        useSessionStore.getState().clearSession();
        await tokenStorage.saveRefreshToken('refresh-1');
        vi.mocked(authDatasource.refresh).mockResolvedValue(rotatedDto);

        sessionRepository.handleExternalTokenChange('added');

        await vi.waitFor(() => expect(useSessionStore.getState().status).toBe('authenticated'));
        expect(authDatasource.refresh).toHaveBeenCalledExactlyOnceWith('refresh-1');
      });

      it('added autenticada: troca de conta, encerra e restaura', async () => {
        useSessionStore.getState().setSession('conta-antiga');
        await tokenStorage.saveRefreshToken('refresh-1');
        vi.mocked(authDatasource.refresh).mockResolvedValue(rotatedDto);

        sessionRepository.handleExternalTokenChange('added');

        await vi.waitFor(() => expect(useSessionStore.getState().accessToken).toBe('access-2'));
      });

      it('added em unknown e rotated: nao fazem nada', () => {
        sessionRepository.handleExternalTokenChange('added');
        sessionRepository.handleExternalTokenChange('rotated');

        expect(useSessionStore.getState().status).toBe('unknown');
        expect(authDatasource.refresh).not.toHaveBeenCalled();
      });

      it('added com restore transitorio falho: continua desautenticada, sem rejeicao nao tratada', async () => {
        useSessionStore.getState().clearSession();
        await tokenStorage.saveRefreshToken('refresh-1');
        vi.mocked(authDatasource.refresh).mockRejectedValue(apiError(null, NETWORK_ERROR));

        sessionRepository.handleExternalTokenChange('added');
        await vi.waitFor(() => expect(authDatasource.refresh).toHaveBeenCalled());
        await new Promise((resolve) => setTimeout(resolve, 0));

        expect(useSessionStore.getState().status).toBe('unauthenticated');
      });
    });

    it('startCrossTabSync deve ligar o evento storage a handleExternalTokenChange e permitir cancelar', () => {
      useSessionStore.getState().setSession('a');
      const stop = sessionRepository.startCrossTabSync();

      window.dispatchEvent(
        new StorageEvent('storage', { key: REFRESH_TOKEN_KEY, oldValue: 'x', newValue: null, storageArea: localStorage }),
      );
      expect(useSessionStore.getState().status).toBe('unauthenticated');

      stop();
      useSessionStore.getState().setSession('b');
      window.dispatchEvent(
        new StorageEvent('storage', { key: REFRESH_TOKEN_KEY, oldValue: 'x', newValue: null, storageArea: localStorage }),
      );
      expect(useSessionStore.getState().status).toBe('authenticated');
    });
  });
});

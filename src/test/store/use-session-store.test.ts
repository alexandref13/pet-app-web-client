import { initialSessionState, selectIsAuthenticated, useSessionStore } from '@/store/use-session-store';

describe('useSessionStore', () => {
  beforeEach(() => {
    useSessionStore.setState(initialSessionState);
  });

  it('deve iniciar desconhecida e sem token', () => {
    expect(useSessionStore.getState()).toMatchObject({ status: 'unknown', accessToken: null });
  });

  it('deve autenticar ao definir a sessao', () => {
    useSessionStore.getState().setSession('a');

    expect(useSessionStore.getState()).toMatchObject({ status: 'authenticated', accessToken: 'a' });
  });

  it('deve desautenticar ao limpar a sessao', () => {
    useSessionStore.getState().setSession('a');
    useSessionStore.getState().clearSession();

    expect(useSessionStore.getState()).toMatchObject({ status: 'unauthenticated', accessToken: null });
  });

  it('deve iniciar sem motivo de encerramento', () => {
    expect(useSessionStore.getState().endReason).toBeNull();
  });

  it('deve guardar o motivo ao limpar a sessao e esquece-lo sem motivo', () => {
    useSessionStore.getState().clearSession('expired');
    expect(useSessionStore.getState().endReason).toBe('expired');

    useSessionStore.getState().clearSession();
    expect(useSessionStore.getState().endReason).toBeNull();
  });

  it('deve limpar o motivo ao iniciar sessao ou ao dispensa-lo', () => {
    useSessionStore.getState().clearSession('expired');
    useSessionStore.getState().dismissEndReason();
    expect(useSessionStore.getState().endReason).toBeNull();

    useSessionStore.getState().clearSession('expired');
    useSessionStore.getState().setSession('a');
    expect(useSessionStore.getState().endReason).toBeNull();
  });

  it('nao deve guardar refresh token no estado', () => {
    const keys = Object.keys(useSessionStore.getState()).join(',').toLowerCase();

    expect(keys).not.toContain('refresh');
  });

  it.each([
    ['unknown', false],
    ['unauthenticated', false],
    ['authenticated', true],
  ] as const)('selectIsAuthenticated: %s → %s', (status, expected) => {
    expect(selectIsAuthenticated({ status })).toBe(expected);
  });
});

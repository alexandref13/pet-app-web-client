import { create } from 'zustand';

import type { SessionEndReason } from '@/data/models/session-end-reason';

export type SessionStatus = 'unknown' | 'authenticated' | 'unauthenticated';

type SessionState = {
  status: SessionStatus;
  accessToken: string | null;
  // Por que a última sessão terminou (aviso na tela de login); só memória
  endReason: SessionEndReason | null;
  setSession: (accessToken: string) => void;
  clearSession: (reason?: SessionEndReason | null) => void;
  dismissEndReason: () => void;
};

export const initialSessionState = { status: 'unknown', accessToken: null, endReason: null } satisfies Pick<
  SessionState,
  'status' | 'accessToken' | 'endReason'
>;

// Só memória: o refresh token fica no armazenamento seguro (token-storage), nunca aqui
export const useSessionStore = create<SessionState>()((set) => ({
  ...initialSessionState,
  setSession: (accessToken) => set({ status: 'authenticated', accessToken, endReason: null }),
  clearSession: (reason = null) => set({ status: 'unauthenticated', accessToken: null, endReason: reason }),
  dismissEndReason: () => set({ endReason: null }),
}));

// Guarda e telas do visitante (WC-016): só 'authenticated' tem conta; 'unknown' (boot) e 'unauthenticated' não
export const selectIsAuthenticated = (state: Pick<SessionState, 'status'>): boolean => state.status === 'authenticated';

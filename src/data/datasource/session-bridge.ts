// Ponte injetada pelo app: o http-client conhece a sessão sem importar store nem repository
export type SessionBridge = {
  getAccessToken: () => string | null;
  refreshSession: () => Promise<void>;
  clearSession: () => Promise<void>;
};

let currentBridge: SessionBridge | null = null;

export function registerSessionBridge(bridge: SessionBridge | null): void {
  currentBridge = bridge;
}

export function getSessionBridge(): SessionBridge | null {
  return currentBridge;
}

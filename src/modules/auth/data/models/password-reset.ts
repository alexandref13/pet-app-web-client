// Concessão para trocar a senha: só em memória (estado React do fluxo), nunca na URL, no histórico ou no storage
export type ResetGrant = {
  resetToken: string;
  // epoch em ms calculado no navegador a partir de expires_in
  expiresAt: number;
};

export type ConfirmPasswordResetInput = {
  resetToken: string;
  newPassword: string;
  newPasswordConfirmation: string;
};

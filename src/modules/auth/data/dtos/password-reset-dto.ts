// POST /auth/password-reset/request, /verify e /confirm (../backend/docs/api/auth.md § Password reset)
export type PasswordResetRequestDto = { email: string };
export type VerifyResetCodeRequestDto = { email: string; code: string };
export type VerifyResetCodeResponseDto = { reset_token: string; expires_in: number };
export type ConfirmPasswordResetRequestDto = {
  reset_token: string;
  new_password: string;
  new_password_confirmation: string;
};

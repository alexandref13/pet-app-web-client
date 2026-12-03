// POST /auth/email-verification/confirm e /resend (../backend/docs/api/auth.md)
export type ConfirmEmailRequestDto = { email: string; code: string };
export type ResendCodeRequestDto = { email: string };
// Corpo dos 202 (reenvio): mensagem genérica, sempre igual
export type MessageResponseDto = { message: string };

// POST /me/email-change, /confirm e /resend (../backend/docs/api/auth.md § Change e-mail, logged in).
// Os 202 respondem MessageResponseDto; o 200 do confirm responde TokenResponseDto (mesmo corpo do login).
export type EmailChangeRequestDto = { new_email: string; current_password: string };
export type ConfirmEmailChangeRequestDto = { code: string };

// Passo 1 da troca de e-mail: a senha atual vai exatamente como digitada e nunca sai da mutation (gcTime 0 + reset)
export type EmailChangeInput = {
  newEmail: string;
  currentPassword: string;
};

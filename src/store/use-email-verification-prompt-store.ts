import { create } from 'zustand';

type EmailVerificationPromptState = {
  isPending: boolean;
  requestPrompt: () => void;
  clear: () => void;
};

// Pede a página "Confirmar e-mail" logo após o cadastro (mesma regra do app mobile, MOB-029): só memória, só o
// cadastro abre; login e recarga não perguntam de novo (a Conta e o Início mantêm o atalho). Quem consome é o
// AfterSignInRedirect, que limpa o pedido ao redirecionar.
export const useEmailVerificationPromptStore = create<EmailVerificationPromptState>()((set) => ({
  isPending: false,
  requestPrompt: () => set({ isPending: true }),
  clear: () => set({ isPending: false }),
}));

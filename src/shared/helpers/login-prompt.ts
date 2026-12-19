// Convite para entrar (WC-016, mesmos textos do MOB-033): por que a conta é pedida define a mensagem
export type LoginPromptReason = 'home' | 'agenda' | 'pets' | 'petForm' | 'booking' | 'account' | 'verifyEmail';

export const LOGIN_PROMPT_TITLE = 'Entre ou crie uma conta';
export const LOGIN_PROMPT_LOGIN = 'Entrar';
export const LOGIN_PROMPT_REGISTER = 'Criar conta';
export const LOGIN_PROMPT_DISMISS = 'Agora não';

const ACCOUNT_MESSAGE = 'Entre para ver seu perfil e seus endereços.';

export const LOGIN_PROMPT_COPY: Record<LoginPromptReason, string> = {
  home: 'Entre para agendar serviços e cadastrar seus pets.',
  agenda: 'Entre na sua conta para ver seus agendamentos.',
  pets: 'Entre na sua conta para ver e cadastrar seus pets.',
  petForm: 'Para cadastrar um pet, entre na sua conta ou crie uma.',
  booking: 'Para agendar um serviço, entre na sua conta ou crie uma.',
  account: ACCOUNT_MESSAGE,
  // Confirmar e-mail é parte da conta: mesma mensagem
  verifyEmail: ACCOUNT_MESSAGE,
};

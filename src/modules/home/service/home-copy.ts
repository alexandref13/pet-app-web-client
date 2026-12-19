// Textos do Início (design v1 · 02; MOB-007/033/034). Afirmados em teste
export const HOME_TITLE = 'Início';
export const HOME_HEADLINE = 'Banho e tosa perto de você, sem fila';
export const EMAIL_NOT_VERIFIED_NOTICE = 'Confirme seu e-mail para poder agendar.';
export const CONFIRM_EMAIL_LABEL = 'Confirmar e-mail';
export const GENERIC_GREETING = 'Olá!';

// "Olá, Ana!"; sem nome (visitante ou /me ainda chegando) "Olá!"
export function greetingFor(firstName: string): string {
  return firstName === '' ? GENERIC_GREETING : `Olá, ${firstName}!`;
}

// Próximo agendamento
export const NEXT_APPOINTMENT_TITLE = 'Próximo agendamento';
export const LOADING_NEXT_APPOINTMENT_LABEL = 'Carregando próximo agendamento';
export const NO_APPOINTMENT_TITLE = 'Nenhum agendamento marcado';
export const NO_APPOINTMENT_DESCRIPTION = 'Agende banho, tosa e outros serviços para seu pet.';
export const EXPLORE_STORES_LABEL = 'Explorar lojas';
export const VIEW_DETAILS_LABEL = 'Ver detalhes';
// Complementos só para o leitor de tela: o nome acessível começa pelo texto visível (WCAG 2.5.3)
export const VIEW_DETAILS_SUFFIX = 'do agendamento';

// Meus pets
export const PETS_TITLE = 'Meus pets';
export const MANAGE_PETS_LABEL = 'Gerenciar';
export const MANAGE_PETS_SUFFIX = 'pets';
export const LOADING_PETS_LABEL = 'Carregando pets';
export const ADD_PET_LABEL = 'Cadastrar pet';

// Atalhos
export const SHORTCUTS_TITLE = 'Atalhos';

// Vitrine
export const SHOWCASE_TITLE = 'Pet shops';
export const SEE_ALL_STORES_LABEL = 'Ver todos';
export const SEE_ALL_STORES_SUFFIX = 'os pet shops';
export const LOADING_STORES_LABEL = 'Carregando lojas';
export const NO_STORES_MESSAGE = 'Nenhuma loja com serviços por enquanto.';

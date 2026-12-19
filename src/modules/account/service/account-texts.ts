// Textos da conta (WC-009), iguais aos do app mobile (MOB-004/008/013/025) quando existem lá

// Avisos levados pela navegação (location.state.notice) e mostrados uma vez na página de destino
export const PROFILE_UPDATED_NOTICE = 'Perfil atualizado.';
export const PASSWORD_CHANGED_NOTICE = 'Senha alterada.';
export const ADDRESS_CREATED_NOTICE = 'Endereço cadastrado.';
export const ADDRESS_UPDATED_NOTICE = 'Endereço atualizado.';
export const ADDRESS_NOT_FOUND_NOTICE = 'Endereço não encontrado.';
// Resultado de ações na própria lista de endereços (role="status")
export const ADDRESS_DELETED_STATUS = 'Endereço excluído.';
export const DEFAULT_ADDRESS_CHANGED_STATUS = 'Endereço padrão alterado.';

export type AccountNoticeState = { notice: string };

export function toNoticeState(notice: string): AccountNoticeState {
  return { notice };
}

// Títulos das páginas (h1) e itens do menu
export const ACCOUNT_TITLE = 'Conta';
export const EDIT_PROFILE_TITLE = 'Editar perfil';
export const CHANGE_PASSWORD_TITLE = 'Alterar senha';
// Página no módulo auth (WC-010); aqui só o rótulo do menu
export const CHANGE_EMAIL_LABEL = 'Alterar e-mail';
export const ADDRESSES_TITLE = 'Endereços';
export const NEW_ADDRESS_TITLE = 'Novo endereço';
export const EDIT_ADDRESS_TITLE = 'Editar endereço';
export const ACCOUNT_SUMMARY_LABEL = 'Resumo';
export const ACCOUNT_MENU_LABEL = 'Conta';
export const BACK_TO_ACCOUNT_LABEL = 'Voltar para Conta';

// Conta
export const EMAIL_VERIFIED_LABEL = 'E-mail verificado';
export const EMAIL_NOT_VERIFIED_LABEL = 'E-mail não verificado';
export const VERIFY_EMAIL_LABEL = 'Verificar agora';
export const LOADING_ACCOUNT_LABEL = 'Carregando sua conta';

// Editar perfil
export const PHONE_HINT = 'A loja usa esse número para falar com você sobre agendamentos.';
export const PROFILE_PHOTO_LABEL = 'Foto de perfil';
export const PROFILE_PHOTO_ALT = 'Sua foto';

// Endereços
export const MAX_ADDRESSES = 10;
export const ADDRESS_LIMIT_NOTE = 'Você pode cadastrar até 10 endereços.';
export const ADD_ADDRESS_LABEL = 'Novo endereço';
export const EMPTY_ADDRESSES_TITLE = 'Nenhum endereço cadastrado';
export const EMPTY_ADDRESSES_DESCRIPTION = 'Cadastre um endereço para receber pedidos e agilizar agendamentos.';
export const EMPTY_ADDRESSES_ACTION = 'Cadastrar endereço';
export const LOADING_ADDRESSES_LABEL = 'Carregando endereços';
export const DEFAULT_ADDRESS_BADGE = 'Padrão';
export const DELETE_ADDRESS_TITLE = 'Excluir endereço?';
export const DELETE_ADDRESS_CONFIRM = 'Excluir';
export const USE_AS_DEFAULT_LABEL = 'Usar como endereço padrão';

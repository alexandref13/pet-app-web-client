// Textos do passo 3 e da página de confirmado (WC-017; afirmados em teste)
export const CONFIRM_LABEL = 'Confirmar';
// Complemento só para o leitor de tela do "Confirmar" da barra (o nome contém o texto visível, WCAG 2.5.3)
export const CONFIRM_LABEL_SUFFIX = 'agendamento';
export const CONFIRM_BOOKING_LABEL = 'Confirmar agendamento';
export const CONFIRMING_ANNOUNCEMENT = 'Confirmando agendamento';

export const CHANGE_LABEL = 'Alterar';
export const CHANGE_LABEL_SUFFIX = 'escolhas';
export const WHEN_LABEL = 'Quando';
export const PET_ROW_LABEL = 'Pet';
export const PROFESSIONAL_ROW_LABEL = 'Profissional';
export const PRICE_ROW_LABEL = 'Valor';

export const CUSTOMER_NOTE_MAX = 500;
export const CUSTOMER_NOTE_LABEL = 'Observações para a loja (opcional)';
export const CUSTOMER_NOTE_HINT = 'A loja lê antes do atendimento.';
export const CUSTOMER_NOTE_PLACEHOLDER = 'Ex.: tem medo de secador.';
// Campo do 422 no fio (o formulário usa customerNote)
export const CUSTOMER_NOTE_WIRE_FIELD = 'customer_note';

// Erros que ficam no passo 3
export const SERVICE_NOT_FOUND_MESSAGE = 'Serviço não encontrado.';
export const PET_NOT_FOUND_MESSAGE = 'Pet não encontrado.';
// A rede pode ter caído depois de o servidor gravar: sem chave de idempotência, o tutor confere antes de repetir
export const UNCERTAIN_RESULT_MESSAGE = 'Não foi possível confirmar agora. Confira em Agenda antes de tentar de novo.';
export const CHOOSE_OTHER_TIME_LABEL = 'Escolher outro horário';
export const VIEW_APPOINTMENT_LABEL = 'Ver agendamento';
export const CHOOSE_OTHER_PET_LABEL = 'Escolher outro pet';
export const VIEW_AGENDA_LABEL = 'Ver agenda';

// Avisos levados aos passos 1–2 (mesma região do WC-005)
export const SLOT_TAKEN_FALLBACK_NOTICE = 'Esse horário não está mais disponível. Escolha outro horário.';
export const PET_SIZE_NOT_ACCEPTED_FALLBACK_NOTICE = 'Este serviço não atende o porte deste pet.';
export const PET_GONE_NOTICE = 'O pet escolhido não foi encontrado. Escolha outro.';

// Página de confirmado (frame 08, A1)
export const CONFIRMED_TITLE = 'Agendamento confirmado';
export const CONFIRMED_DESCRIPTION = 'Você encontra este agendamento na sua Agenda.';
export const VIEW_IN_AGENDA_LABEL = 'Ver na agenda';
export const BACK_HOME_LABEL = 'Voltar ao início';
export const APPOINTMENT_LOADING_LABEL = 'Carregando agendamento';
export const APPOINTMENT_NOT_FOUND_MESSAGE = 'Agendamento não encontrado.';
export const APPOINTMENT_PAGE_TITLE = 'Agendamento';

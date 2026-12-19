// Erro em linha do passo 3 (WC-017) e a ação oferecida junto: outro horário, outro pet, voltar à loja ou a Agenda
export type ConfirmErrorAction = 'chooseTime' | 'choosePet' | 'backToStore' | 'viewAgenda';

export type ConfirmError = {
  message: string;
  action: ConfirmErrorAction | null;
  // 409 PET_SCHEDULE_CONFLICT: agendamento que ocupa o horário, quando o corpo o traz
  conflictAppointmentId: string | null;
};

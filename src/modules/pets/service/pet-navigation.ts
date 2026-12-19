// Avisos levados pela navegação (location.state.notice) e mostrados uma vez na página de destino
export const PET_CREATED_NOTICE = 'Pet cadastrado.';
export const PET_UPDATED_NOTICE = 'Pet atualizado.';
export const PET_DELETED_NOTICE = 'Pet excluído.';
export const PET_NOT_FOUND_NOTICE = 'Pet não encontrado.';

export type PetNoticeState = { notice: string };

export function toNoticeState(notice: string): PetNoticeState {
  return { notice };
}

import type { PhotoChange } from '@/data/models/image';

// Texto do PhotoField (role="status") para o rascunho da foto: pets (WC-008) e perfil (WC-009)
export const NEW_PHOTO_STATUS = 'Foto escolhida. Ela será enviada ao salvar.';
export const REMOVE_PHOTO_STATUS = 'A foto será removida ao salvar.';

export function photoDraftStatus(draft: PhotoChange): string | null {
  if (draft.type === 'replace') return NEW_PHOTO_STATUS;
  if (draft.type === 'remove') return REMOVE_PHOTO_STATUS;
  return null;
}

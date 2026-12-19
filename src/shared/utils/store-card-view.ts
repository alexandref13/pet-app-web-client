import type { Store } from '@/data/models/store';
import { addressShortLine } from '@/shared/helpers/address-lines';

export const ADDRESS_NOT_INFORMED = 'Endereço não informado';

// O que o StoreCard mostra de uma loja: Explorar (WC-003) e a vitrine do Início (WC-012)
export type StoreCardView = {
  id: string;
  name: string;
  imageUrl: string | null;
  // "Bairro, Cidade/UF" ou "Endereço não informado"
  addressLabel: string;
};

export function toStoreCardView(store: Store): StoreCardView {
  return {
    id: store.id,
    name: store.name,
    imageUrl: store.imageUrl,
    addressLabel: store.address ? addressShortLine(store.address) : ADDRESS_NOT_INFORMED,
  };
}

import { addressShortLine } from '@/shared/helpers/address-lines';

import type { Store } from '../data/models/store';

export const ADDRESS_NOT_INFORMED = 'Endereço não informado';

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

function storesCount(total: number): string {
  return total === 1 ? '1 loja' : `${total} lojas`;
}

// Texto anunciado (role="status") quando o resultado aplicado muda: "N lojas" ou "N lojas para “termo”"
export function resultsSummary(total: number, term: string): string {
  const count = storesCount(total);
  return term === '' ? count : `${count} para “${term}”`;
}

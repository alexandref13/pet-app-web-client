import { toStore } from '@/data/repository/stores-repository';
import { ADDRESS_NOT_INFORMED, toStoreCardView } from '@/shared/utils/store-card-view';
import { otherStoreDto, STORE_ID, STORE_PHOTO_SRC, storeDto } from '@/test/support/stores';

describe('store-card-view', () => {
  it('cartão com "Bairro, Cidade/UF"', () => {
    expect(toStoreCardView(toStore(storeDto))).toEqual({
      id: STORE_ID,
      name: 'Loja Demo Pet App',
      imageUrl: STORE_PHOTO_SRC,
      addressLabel: 'Bela Vista, São Paulo/SP',
    });
  });

  it('sem endereço: "Endereço não informado"', () => {
    expect(toStoreCardView(toStore(otherStoreDto)).addressLabel).toBe(ADDRESS_NOT_INFORMED);
    expect(ADDRESS_NOT_INFORMED).toBe('Endereço não informado');
  });
});

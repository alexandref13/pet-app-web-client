import { toStore } from '@/modules/stores/data/repository/stores-repository';
import { ADDRESS_NOT_INFORMED, resultsSummary, toStoreCardView } from '@/modules/stores/service/store-formatters';
import { otherStoreDto, STORE_ID, STORE_PHOTO_SRC, storeDto } from '@/test/support/stores';

describe('store-formatters', () => {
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

  it.each([
    [0, '', '0 lojas'],
    [1, '', '1 loja'],
    [24, '', '24 lojas'],
    [1, 'amigo', '1 loja para “amigo”'],
    [3, 'pet', '3 lojas para “pet”'],
  ])('resumo de %i com "%s" → %s', (total, term, expected) => {
    expect(resultsSummary(total, term)).toBe(expected);
  });
});

import { ADDRESS_FIELD_NAMES, EMPTY_ADDRESS_FIELDS_VALUES, toAddress } from '@/shared/utils/address-fields';
import { ADDRESS_FIELD_VALIDATORS } from '@/shared/validation/address-validation';

describe('address-fields', () => {
  it('ordem do mobile e uma regra por campo', () => {
    expect(ADDRESS_FIELD_NAMES).toEqual(['zipCode', 'street', 'number', 'complement', 'neighborhood', 'city', 'state']);
    expect(Object.keys(ADDRESS_FIELD_VALIDATORS).sort()).toEqual([...ADDRESS_FIELD_NAMES].sort());
    expect(Object.keys(EMPTY_ADDRESS_FIELDS_VALUES).sort()).toEqual([...ADDRESS_FIELD_NAMES].sort());
  });

  it('toAddress: CEP so digitos, textos aparados, complemento em branco = null', () => {
    expect(
      toAddress({
        zipCode: '01310-100',
        street: ' Avenida Paulista ',
        number: ' 1000 ',
        complement: '   ',
        neighborhood: ' Bela Vista ',
        city: ' São Paulo ',
        state: 'SP',
      }),
    ).toEqual({
      zipCode: '01310100',
      street: 'Avenida Paulista',
      number: '1000',
      complement: null,
      neighborhood: 'Bela Vista',
      city: 'São Paulo',
      state: 'SP',
    });
  });
});

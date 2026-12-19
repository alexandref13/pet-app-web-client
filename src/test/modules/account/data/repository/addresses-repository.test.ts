import { INVALID_RESPONSE } from '@/data/datasource/api-error';
import { addressesDatasource } from '@/modules/account/data/datasource/addresses-datasource';
import type { UserAddressDto } from '@/modules/account/data/dtos/address-dto';
import type { AddressInput } from '@/modules/account/data/models/address';
import {
  addressesRepository,
  toUserAddress,
  toUserAddressList,
} from '@/modules/account/data/repository/addresses-repository';
import { ADDRESS_ID, defaultAddressDto, otherAddressDto } from '@/test/support/account';

vi.mock('@/modules/account/data/datasource/addresses-datasource');

const input: AddressInput = {
  label: null,
  zipCode: '01310100',
  street: 'Avenida Paulista',
  number: '1000',
  complement: null,
  neighborhood: 'Bela Vista',
  city: 'São Paulo',
  state: 'SP',
  isDefault: true,
};

describe('addressesRepository', () => {
  it('toUserAddress mapeia o contrato; apelido/complemento em branco viram null', () => {
    expect(toUserAddress(defaultAddressDto)).toEqual({
      id: ADDRESS_ID,
      label: 'Casa',
      zipCode: '01310100',
      street: 'Avenida Paulista',
      number: '1000',
      complement: 'Apto 12',
      neighborhood: 'Bela Vista',
      city: 'São Paulo',
      state: 'SP',
      isDefault: true,
      createdAt: '2026-11-01T10:00:00Z',
    });
    expect(toUserAddress({ ...otherAddressDto, label: '  ', complement: '' })).toMatchObject({
      label: null,
      complement: null,
      isDefault: false,
    });
  });

  it.each([
    ['nulo', null],
    ['texto', 'x'],
    ['sem id', { ...defaultAddressDto, id: undefined }],
  ])('falha fechado com corpo %s', (_label, body) => {
    expect(() => toUserAddress(body as unknown as UserAddressDto)).toThrow(
      expect.objectContaining({ code: INVALID_RESPONSE }),
    );
  });

  it('lista que nao e array: INVALID_RESPONSE', () => {
    expect(() => toUserAddressList({} as unknown as UserAddressDto[])).toThrow(
      expect.objectContaining({ code: INVALID_RESPONSE }),
    );
  });

  it('cadastro manda todas as chaves e is_default', async () => {
    vi.mocked(addressesDatasource.create).mockResolvedValue(defaultAddressDto);

    await addressesRepository.create(input);

    expect(addressesDatasource.create).toHaveBeenCalledWith({
      label: null,
      zip_code: '01310100',
      street: 'Avenida Paulista',
      number: '1000',
      complement: null,
      neighborhood: 'Bela Vista',
      city: 'São Paulo',
      state: 'SP',
      is_default: true,
    });
  });

  it('edicao nunca manda is_default (o PUT ignora)', async () => {
    vi.mocked(addressesDatasource.update).mockResolvedValue(defaultAddressDto);

    await addressesRepository.update(ADDRESS_ID, input);

    const body = vi.mocked(addressesDatasource.update).mock.calls[0][1];
    expect(Object.hasOwn(body, 'is_default')).toBe(false);
    expect(body).toHaveProperty('zip_code', '01310100');
  });
});

import { addressShortLine } from '@/shared/helpers/address-lines';

describe('addressShortLine', () => {
  it('monta "Bairro, Cidade/UF"', () => {
    expect(addressShortLine({ neighborhood: 'Pinheiros', city: 'São Paulo', state: 'SP' })).toBe('Pinheiros, São Paulo/SP');
  });
});

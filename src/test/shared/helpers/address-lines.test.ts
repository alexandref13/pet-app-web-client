import { addressFullLine, addressShortLine } from '@/shared/helpers/address-lines';

const place = { neighborhood: 'Bela Vista', city: 'São Paulo', state: 'SP' };

describe('addressShortLine', () => {
  it('monta "Bairro, Cidade/UF"', () => {
    expect(addressShortLine({ neighborhood: 'Pinheiros', city: 'São Paulo', state: 'SP' })).toBe('Pinheiros, São Paulo/SP');
  });
});

describe('addressFullLine', () => {
  it('monta "Rua, nº, compl. — Bairro, Cidade/UF"', () => {
    expect(addressFullLine({ ...place, street: 'Avenida Paulista', number: '1000', complement: 'Loja 3' })).toBe(
      'Avenida Paulista, 1000, Loja 3 — Bela Vista, São Paulo/SP',
    );
  });

  it('sem complemento, sem a vírgula extra', () => {
    expect(addressFullLine({ ...place, street: 'Avenida Paulista', number: '1000', complement: null })).toBe(
      'Avenida Paulista, 1000 — Bela Vista, São Paulo/SP',
    );
  });
});

import { emptyRegisterValues, toRegisterInput } from '@/modules/auth/service/register-form-mapper';

describe('toRegisterInput', () => {
  it('apara textos, deixa so digitos no telefone e nunca altera a senha', () => {
    expect(
      toRegisterInput({
        ...emptyRegisterValues,
        name: '  Ana Souza ',
        email: ' ana@petapp.local ',
        phone: '(11) 98765-4321',
        password: ' senha 1 ',
        passwordConfirmation: ' senha 1 ',
        birthDate: '1990-05-20',
      }),
    ).toEqual({
      name: 'Ana Souza',
      email: 'ana@petapp.local',
      phone: '11987654321',
      password: ' senha 1 ',
      birthDate: '1990-05-20',
      address: null,
    });
  });

  it('data de nascimento vazia vira null', () => {
    expect(toRegisterInput({ ...emptyRegisterValues, birthDate: ' ' }).birthDate).toBeNull();
  });

  // WC-011
  const address = {
    zipCode: '01310-100',
    street: ' Avenida Paulista ',
    number: ' 1000 ',
    complement: ' Apto 12 ',
    neighborhood: ' Bela Vista ',
    city: ' São Paulo ',
    state: 'SP',
  };

  it('com "Adicionar endereco": CEP so digitos, textos aparados', () => {
    expect(toRegisterInput({ ...emptyRegisterValues, hasAddress: true, address }).address).toEqual({
      zipCode: '01310100',
      street: 'Avenida Paulista',
      number: '1000',
      complement: 'Apto 12',
      neighborhood: 'Bela Vista',
      city: 'São Paulo',
      state: 'SP',
    });
  });

  it('desligado: address null mesmo com campos preenchidos', () => {
    expect(toRegisterInput({ ...emptyRegisterValues, hasAddress: false, address }).address).toBeNull();
  });
});

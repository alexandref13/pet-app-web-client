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
});

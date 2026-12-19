import { toUser } from '@/data/repository/me-repository';
import {
  addressLines,
  formatAddressLine,
  formatBirthDate,
  formatMemberSince,
  formatPetCount,
  toAccountSummaryView,
  toAccountView,
  toAddressView,
} from '@/modules/account/service/account-formatters';
import {
  EMPTY_ADDRESS_FORM_VALUES,
  toAddressFormValues,
  toAddressInput,
} from '@/modules/account/service/address-form-mapper';
import {
  toPasswordChangeInput,
  toProfileFormValues,
  toProfileInput,
} from '@/modules/account/service/profile-form-mapper';
import { defaultAddress, otherAddress } from '@/test/support/account';
import { customerMeDto } from '@/test/support/session';

describe('profile-form-mapper', () => {
  it('pre-preenche com o celular mascarado e a data AAAA-MM-DD (vazia sem data)', () => {
    expect(toProfileFormValues(toUser({ ...customerMeDto, birth_date: '1990-05-20' }))).toEqual({
      name: 'Ana Souza',
      phone: '(11) 98765-4321',
      birthDate: '1990-05-20',
    });
    expect(toProfileFormValues(toUser(customerMeDto)).birthDate).toBe('');
  });

  it('nome aparado, celular so digitos, data em branco = null', () => {
    expect(toProfileInput({ name: '  Ana  ', phone: '(11) 98765-4321', birthDate: '  ' })).toEqual({
      name: 'Ana',
      phone: '11987654321',
      birthDate: null,
    });
    expect(toProfileInput({ name: 'Ana', phone: '1198765432', birthDate: '1990-05-20' }).birthDate).toBe('1990-05-20');
  });

  it('senhas vao exatamente como digitadas', () => {
    const values = { currentPassword: ' a ', newPassword: ' bbbbbb ', newPasswordConfirmation: ' bbbbbb ' };
    expect(toPasswordChangeInput(values)).toEqual(values);
  });
});

describe('address-form-mapper', () => {
  it('pre-preenche com o CEP mascarado e opcionais vazios', () => {
    expect(toAddressFormValues(otherAddress)).toEqual({
      label: '',
      zipCode: '20040-002',
      street: 'Rua da Assembleia',
      number: '10',
      complement: '',
      neighborhood: 'Centro',
      city: 'Rio de Janeiro',
      state: 'RJ',
      isDefault: false,
    });
  });

  it('cadastro: CEP so digitos, textos aparados, opcionais em branco = null, com isDefault', () => {
    const values = {
      ...EMPTY_ADDRESS_FORM_VALUES,
      label: '  ',
      zipCode: '01310-100',
      street: ' Avenida Paulista ',
      number: ' 1000 ',
      complement: '   ',
      neighborhood: ' Bela Vista ',
      city: ' São Paulo ',
      state: 'SP',
      isDefault: true,
    };
    expect(toAddressInput(values, 'create')).toEqual({
      label: null,
      zipCode: '01310100',
      street: 'Avenida Paulista',
      number: '1000',
      complement: null,
      neighborhood: 'Bela Vista',
      city: 'São Paulo',
      state: 'SP',
      isDefault: true,
    });
  });

  it('edicao: sem isDefault', () => {
    expect(Object.hasOwn(toAddressInput(toAddressFormValues(defaultAddress), 'edit'), 'isDefault')).toBe(false);
  });
});

describe('account-formatters', () => {
  it('data de nascimento dd/mm/aaaa ou "Nao informada"', () => {
    expect(formatBirthDate('1990-05-20')).toBe('20/05/1990');
    expect(formatBirthDate(null)).toBe('Não informada');
  });

  it.each([
    [0, 'Nenhum pet'],
    [1, '1 pet'],
    [3, '3 pets'],
  ])('%i pets → %s', (count, text) => {
    expect(formatPetCount(count)).toBe(text);
  });

  it('endereco em linhas e numa linha so', () => {
    expect(addressLines(defaultAddress)).toEqual([
      'Avenida Paulista, 1000 - Apto 12',
      'Bela Vista, São Paulo/SP',
      'CEP 01310-100',
    ]);
    expect(formatAddressLine(otherAddress)).toBe('Rua da Assembleia, 10 · Centro, Rio de Janeiro/RJ · CEP 20040-002');
    expect(formatAddressLine(null)).toBe('Nenhum endereço');
  });

  it('cliente desde o mes da criacao (fuso de Sao Paulo); data invalida = null', () => {
    expect(formatMemberSince('2026-11-15T12:00:00Z')).toBe('Cliente desde novembro de 2026');
    // 1º de dezembro 01:00 UTC ainda é novembro em São Paulo
    expect(formatMemberSince('2026-12-01T01:00:00Z')).toBe('Cliente desde novembro de 2026');
    expect(formatMemberSince('x')).toBeNull();
  });

  it('view da conta', () => {
    const user = toUser({ ...customerMeDto, pet_ids: ['a', 'b'], email_verified: false });
    expect(toAccountView(user)).toEqual({
      name: 'Ana Souza',
      email: 'cliente@petapp.local',
      isEmailVerified: false,
      initials: 'AS',
      photoUrl: null,
      phone: '(11) 98765-4321',
      birthDate: 'Não informada',
      defaultAddress: 'Nenhum endereço',
      petCount: '2 pets',
    });
    expect(toAccountSummaryView(user)).toMatchObject({ name: 'Ana Souza', initials: 'AS' });
  });

  it('view do endereco: apelido ou "Endereco N" e a confirmacao de exclusao', () => {
    expect(toAddressView(defaultAddress, 0)).toMatchObject({
      title: 'Casa',
      isDefault: true,
      deleteDescription: '"Casa" é o seu endereço padrão. O endereço mais antigo passa a ser o padrão.',
    });
    expect(toAddressView(otherAddress, 1)).toMatchObject({
      title: 'Endereço 2',
      deleteDescription: '"Endereço 2" será removido da sua conta.',
    });
  });
});

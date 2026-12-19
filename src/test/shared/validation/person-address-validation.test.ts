import {
  validateAddressLabel,
  validateAddressNumber,
  validateCity,
  validateComplement,
  validateNeighborhood,
  validateState,
  validateStreet,
  validateZipCode,
} from '@/shared/validation/address-validation';
import {
  validateBirthDate,
  validateCurrentPassword,
  validateName,
  validateNewPassword,
  validateNewPasswordConfirmation,
} from '@/shared/validation/person-validation';

describe('person-validation', () => {
  it('nome 2–100 aparado', () => {
    expect(validateName('  ')).toBe('Informe o nome.');
    expect(validateName(' A ')).toBe('O nome deve ter entre 2 e 100 caracteres.');
    expect(validateName('x'.repeat(101))).toBe('O nome deve ter entre 2 e 100 caracteres.');
    expect(validateName(' Ana ')).toBe(true);
  });

  it('nascimento opcional e no passado', () => {
    expect(validateBirthDate('', '2026-12-19')).toBe(true);
    expect(validateBirthDate('2026-02-30', '2026-12-19')).toBe('Informe uma data válida.');
    expect(validateBirthDate('2026-12-19', '2026-12-19')).toBe('A data de nascimento deve estar no passado.');
    expect(validateBirthDate('2026-12-18', '2026-12-19')).toBe(true);
  });

  it('senha nova 6–128 sem aparar e confirmacao igual', () => {
    expect(validateNewPassword('')).toBe('Informe a nova senha.');
    expect(validateNewPassword('     ')).toBe('A senha deve ter entre 6 e 128 caracteres.');
    expect(validateNewPassword('      ')).toBe(true);
    expect(validateNewPasswordConfirmation('', 'abcdef')).toBe('Confirme a nova senha.');
    expect(validateNewPasswordConfirmation('abcdef ', 'abcdef')).toBe('As senhas não conferem.');
    expect(validateNewPasswordConfirmation('abcdef', 'abcdef')).toBe(true);
  });

  it('senha atual: so exige preenchimento e nunca e aparada (espacos contam)', () => {
    expect(validateCurrentPassword('')).toBe('Informe a senha atual.');
    expect(validateCurrentPassword(' ')).toBe(true);
    expect(validateCurrentPassword('x')).toBe(true);
  });
});

describe('address-validation (mesmos textos do backend)', () => {
  it('CEP com 8 digitos', () => {
    expect(validateZipCode(' ')).toBe('Informe o CEP.');
    expect(validateZipCode('01310-10')).toBe('Informe o CEP com 8 dígitos.');
    expect(validateZipCode('01310-100')).toBe(true);
  });

  it.each([
    [validateStreet, 150, 'Informe a rua.', 'A rua deve ter até 150 caracteres.'],
    [validateAddressNumber, 20, 'Informe o número.', 'O número deve ter até 20 caracteres.'],
    [validateNeighborhood, 100, 'Informe o bairro.', 'O bairro deve ter até 100 caracteres.'],
    [validateCity, 100, 'Informe a cidade.', 'A cidade deve ter até 100 caracteres.'],
  ])('obrigatorio com limite %#', (validate, max, required, tooLong) => {
    expect(validate('  ')).toBe(required);
    expect(validate('x'.repeat(max))).toBe(true);
    expect(validate('x'.repeat(max + 1))).toBe(tooLong);
  });

  it('opcionais com limite: complemento 100, apelido 40', () => {
    expect(validateComplement('')).toBe(true);
    expect(validateComplement('x'.repeat(101))).toBe('O complemento deve ter até 100 caracteres.');
    expect(validateAddressLabel('')).toBe(true);
    expect(validateAddressLabel('x'.repeat(40))).toBe(true);
    expect(validateAddressLabel('x'.repeat(41))).toBe('O apelido deve ter até 40 caracteres.');
  });

  it('UF da lista', () => {
    expect(validateState('')).toBe('Informe o estado (UF).');
    expect(validateState('XX')).toBe('Informe o estado (UF).');
    expect(validateState('SP')).toBe(true);
  });
});

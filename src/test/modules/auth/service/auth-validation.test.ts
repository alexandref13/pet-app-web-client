import {
  normalizeCode,
  validateBirthDate,
  validateName,
  validateNewEmail,
  validateNewPassword,
  validateNewPasswordConfirmation,
  validatePasswordConfirmation,
  validatePhone,
  validateRegisterEmail,
  validateRegisterPassword,
  validateVerificationCode,
} from '@/modules/auth/service/auth-validation';
import {
  validateEmail,
  validateLoginPassword,
  validateWhenHasAddress,
} from '@/modules/auth/service/auth-validation';
import { validateZipCode } from '@/shared/validation/address-validation';

describe('validateEmail', () => {
  it.each([
    ['', 'Informe o e-mail.'],
    ['   ', 'Informe o e-mail.'],
    ['abc', 'Informe um e-mail válido.'],
    ['a@b', 'Informe um e-mail válido.'],
    ['a b@c.d', 'Informe um e-mail válido.'],
  ])('deve recusar %j', (value, message) => {
    expect(validateEmail(value)).toBe(message);
  });

  it.each(['a@b.co', '  a@b.co  '])('deve aceitar %j', (value) => {
    expect(validateEmail(value)).toBe(true);
  });
});

describe('validateLoginPassword', () => {
  it('deve recusar vazia e aceitar espacos (senha nao e aparada)', () => {
    expect(validateLoginPassword('')).toBe('Informe a senha.');
    expect(validateLoginPassword(' ')).toBe(true);
  });
});

describe('validateName', () => {
  it.each([
    ['', 'Informe o nome.'],
    ['   ', 'Informe o nome.'],
    ['A', 'O nome deve ter entre 2 e 100 caracteres.'],
    ['a'.repeat(101), 'O nome deve ter entre 2 e 100 caracteres.'],
  ])('recusa %j', (value, message) => {
    expect(validateName(value)).toBe(message);
  });

  it('aceita nome aparado entre 2 e 100', () => {
    expect(validateName('  Ana  ')).toBe(true);
  });
});

describe('validateRegisterEmail', () => {
  it('recusa e-mail acima de 255 caracteres e aceita o valido', () => {
    expect(validateRegisterEmail(`${'a'.repeat(250)}@b.com`)).toBe('O e-mail deve ter até 255 caracteres.');
    expect(validateRegisterEmail('ana@petapp.local')).toBe(true);
    expect(validateRegisterEmail('ana@')).toBe('Informe um e-mail válido.');
  });
});

describe('validateRegisterPassword / validatePasswordConfirmation', () => {
  it('exige de 6 a 128 caracteres sem aparar', () => {
    expect(validateRegisterPassword('')).toBe('Informe a senha.');
    expect(validateRegisterPassword('12345')).toBe('A senha deve ter entre 6 e 128 caracteres.');
    expect(validateRegisterPassword('     ')).toBe('A senha deve ter entre 6 e 128 caracteres.');
    expect(validateRegisterPassword('x'.repeat(129))).toBe('A senha deve ter entre 6 e 128 caracteres.');
    expect(validateRegisterPassword('123456')).toBe(true);
  });

  it('confere a confirmacao', () => {
    expect(validatePasswordConfirmation('', 'abc123')).toBe('Confirme a senha.');
    expect(validatePasswordConfirmation('abc124', 'abc123')).toBe('As senhas não conferem.');
    expect(validatePasswordConfirmation('abc123', 'abc123')).toBe(true);
  });
});

describe('validatePhone', () => {
  it('exige DDD + numero valido (mesma regra do backend)', () => {
    expect(validatePhone('')).toBe('Informe o telefone.');
    expect(validatePhone('(11) 1234-5678')).toBe('Informe um telefone válido com DDD.');
    expect(validatePhone('(11) 98765-4321')).toBe(true);
  });
});

describe('validateBirthDate', () => {
  const today = '2026-12-03';

  it('e opcional', () => {
    expect(validateBirthDate('', today)).toBe(true);
  });

  it('recusa data invalida, de hoje ou futura', () => {
    expect(validateBirthDate('2026-02-30', today)).toBe('Informe uma data válida.');
    expect(validateBirthDate(today, today)).toBe('A data de nascimento deve estar no passado.');
    expect(validateBirthDate('2027-01-01', today)).toBe('A data de nascimento deve estar no passado.');
    expect(validateBirthDate('1990-05-20', today)).toBe(true);
  });
});

describe('codigo de verificacao', () => {
  it('normaliza tirando espacos e mantendo zeros a esquerda', () => {
    expect(normalizeCode(' 012 345 ')).toBe('012345');
  });

  it('exige 6 digitos', () => {
    expect(validateVerificationCode('')).toBe('Informe o código.');
    expect(validateVerificationCode('12345')).toBe('O código deve ter 6 dígitos.');
    expect(validateVerificationCode('12a456')).toBe('O código deve ter 6 dígitos.');
    expect(validateVerificationCode(' 012 345')).toBe(true);
  });
});

describe('nova senha (redefinir)', () => {
  it('exige de 6 a 128 caracteres brutos (espacos contam)', () => {
    expect(validateNewPassword('')).toBe('Informe a nova senha.');
    expect(validateNewPassword('12345')).toBe('A senha deve ter entre 6 e 128 caracteres.');
    expect(validateNewPassword('123456')).toBe(true);
    expect(validateNewPassword('      ')).toBe(true);
    expect(validateNewPassword(' 1234')).toBe('A senha deve ter entre 6 e 128 caracteres.');
    expect(validateNewPassword('x'.repeat(128))).toBe(true);
    expect(validateNewPassword('x'.repeat(129))).toBe('A senha deve ter entre 6 e 128 caracteres.');
  });

  it('confere a confirmacao exata', () => {
    expect(validateNewPasswordConfirmation('', 'abc123')).toBe('Confirme a nova senha.');
    expect(validateNewPasswordConfirmation('abc123 ', 'abc123')).toBe('As senhas não conferem.');
    expect(validateNewPasswordConfirmation('abc123', 'abc123')).toBe(true);
  });
});

describe('validateNewEmail', () => {
  const CURRENT = 'cliente@petapp.local';

  it.each([
    ['', 'Informe o e-mail.'],
    ['   ', 'Informe o e-mail.'],
    ['abc', 'Informe um e-mail válido.'],
    [`${'a'.repeat(250)}@b.com`, 'O e-mail deve ter até 255 caracteres.'],
    [CURRENT, 'Informe um e-mail diferente do atual.'],
    ['  Cliente@PetApp.Local  ', 'Informe um e-mail diferente do atual.'],
  ])('deve recusar %j (mesmas regras do cadastro e diferente do atual)', (value, message) => {
    expect(validateNewEmail(value, CURRENT)).toBe(message);
  });

  it('aceita um e-mail novo, com espacos nas pontas e ate 255 caracteres', () => {
    expect(validateNewEmail('  nova@petapp.local  ', CURRENT)).toBe(true);
    expect(validateNewEmail(`${'a'.repeat(249)}@b.com`, CURRENT)).toBe(true);
    // O atual com espacos (do /me) tambem e comparado aparado
    expect(validateNewEmail('cliente@petapp.local', ` ${CURRENT} `)).toBe('Informe um e-mail diferente do atual.');
  });
});

// WC-011: campos do endereço do cadastro só valem com "Adicionar endereço" ligado
describe('validateWhenHasAddress', () => {
  it('desligado: sempre valido; ligado: aplica a regra do campo', () => {
    const validate = validateWhenHasAddress(validateZipCode);

    expect(validate('', { hasAddress: false })).toBe(true);
    expect(validate('', { hasAddress: true })).toBe('Informe o CEP.');
    expect(validate('01310-100', { hasAddress: true })).toBe(true);
  });
});

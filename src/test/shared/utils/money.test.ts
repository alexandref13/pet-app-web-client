import { centsToReaisInput, formatCents, maskReaisInput, MAX_CENTS, parseReaisToCents } from '@/shared/utils/money';

describe('parseReaisToCents', () => {
  it.each([
    ['89,90', 8990],
    ['12,5', 1250],
    ['12', 1200],
    ['0,05', 5],
    ['1.234,56', 123456],
    ['1234,56', 123456],
    ['1.234', 123400],
    ['  R$ 12,50 ', 1250],
    ['R$12,50', 1250],
    ['007', 700],
    ['0', 0],
    ['0,00', 0],
    ['90.071.992.547.409,91', 9007199254740991],
  ])('deve converter %j para %i centavos', (text, cents) => {
    expect(parseReaisToCents(text)).toEqual({ status: 'ok', cents });
  });

  it.each(['90.071.992.547.409,92', '99999999999999999999'])('deve recusar %j como fora do intervalo', (text) => {
    expect(parseReaisToCents(text)).toEqual({ status: 'out-of-range' });
  });

  it.each(['', '   ', 'R$ '])('deve tratar %j como vazio', (text) => {
    expect(parseReaisToCents(text)).toEqual({ status: 'empty' });
  });

  it('deve recusar mais de 2 casas decimais', () => {
    expect(parseReaisToCents('12,345')).toEqual({ status: 'too-many-decimals' });
  });

  it.each(['12.50', '1.23,45', '12,', ',5', '-5', '+5', 'abc', '12a', '1e3', '12 50', '１２', '1.2345,00'])(
    'deve recusar %j como formato invalido',
    (text) => {
      expect(parseReaisToCents(text)).toEqual({ status: 'invalid' });
    },
  );
});

describe('formatCents', () => {
  it.each([
    [0, 'R$ 0,00'],
    [5, 'R$ 0,05'],
    [8990, 'R$ 89,90'],
    [123456, 'R$ 1.234,56'],
    [MAX_CENTS, 'R$ 90.071.992.547.409,91'],
  ])('deve formatar %i como %s', (cents, expected) => {
    // O Intl usa espaço sem quebra depois de "R$": normaliza para comparar
    expect(formatCents(cents).replace(/\u00a0/g, ' ')).toBe(expected);
  });

  it.each([-1, 1.5, MAX_CENTS + 1, Number.NaN, Number.POSITIVE_INFINITY])('deve recusar %s', (cents) => {
    expect(() => formatCents(cents)).toThrow(RangeError);
  });
});

describe('centsToReaisInput', () => {
  it.each([
    [null, ''],
    [0, '0,00'],
    [5, '0,05'],
    [8990, '89,90'],
    [123456, '1.234,56'],
    [MAX_CENTS, '90.071.992.547.409,91'],
  ])('deve converter %s para %j', (cents, expected) => {
    expect(centsToReaisInput(cents)).toBe(expected);
  });

  it.each([0, 1, 5, 99, 100, 8990, 123456, MAX_CENTS])('deve fazer ida e volta com %i', (cents) => {
    expect(parseReaisToCents(centsToReaisInput(cents))).toEqual({ status: 'ok', cents });
  });

  it.each([0, 5, 8990, 123456, MAX_CENTS])('deve sair no mesmo formato da máscara (%i)', (cents) => {
    expect(maskReaisInput(centsToReaisInput(cents))).toBe(centsToReaisInput(cents));
  });
});

describe('maskReaisInput', () => {
  it.each([
    ['', ''],
    ['abc', ''],
    ['5', '0,05'],
    ['89', '0,89'],
    ['899', '8,99'],
    ['8990', '89,90'],
    ['123456', '1.234,56'],
    ['0', '0,00'],
    ['000', '0,00'],
    ['0005', '0,05'],
    ['00899', '8,99'],
    // o que o input tem depois de cada tecla: o texto mascarado + o novo caractere
    ['89,90', '89,90'],
    ['89,900', '899,00'],
    ['89,9', '8,99'],
    ['1.234,567', '12.345,67'],
    ['R$ 1.234,56', '1.234,56'],
    ['12a3', '1,23'],
    ['9007199254740991', '90.071.992.547.409,91'],
  ])('deve mascarar %j como %j', (input, expected) => {
    expect(maskReaisInput(input)).toBe(expected);
  });

  it('deve parar em 16 dígitos sem perder precisão (acima do limite vira erro na validação)', () => {
    expect(maskReaisInput('99999999999999999')).toBe('99.999.999.999.999,99');
    expect(parseReaisToCents(maskReaisInput('99999999999999999'))).toEqual({ status: 'out-of-range' });
  });

  it('deve produzir só textos que o parser entende', () => {
    for (const digits of ['1', '12', '123', '1234', '12345678', '9007199254740991']) {
      const masked = maskReaisInput(digits);
      expect(parseReaisToCents(masked)).toEqual({ status: 'ok', cents: Number(digits) });
    }
  });
});

import {
  fillSlots,
  firstEmptyIndex,
  fromSlots,
  isComplete,
  onlyDigits,
  toSlots,
  typedDigits,
} from '@/shared/components/OtpField/otp-slots';

describe('otp-slots', () => {
  it('toSlots le um digito por posicao e ignora o que nao e digito', () => {
    expect(toSlots('12 4', 6)).toEqual(['1', '2', '', '4', '', '']);
    expect(toSlots('', 6)).toEqual(['', '', '', '', '', '']);
    expect(toSlots('1234567', 6)).toEqual(['1', '2', '3', '4', '5', '6']);
  });

  it('fromSlots marca buraco com espaco e corta o fim vazio', () => {
    expect(fromSlots(['1', '2', '', '4', '', ''])).toBe('12 4');
    expect(fromSlots(['', '', '', '', '', ''])).toBe('');
    expect(fromSlots(['1', '2', '3', '4', '5', '6'])).toBe('123456');
  });

  it('isComplete e firstEmptyIndex', () => {
    expect(isComplete(['1', '2', '3', '4', '5', '6'])).toBe(true);
    expect(isComplete(['1', '2', '', '4', '5', '6'])).toBe(false);
    expect(firstEmptyIndex(['1', '2', '', '4', '', ''])).toBe(2);
    expect(firstEmptyIndex(['1', '2', '3', '4', '5', '6'])).toBe(-1);
  });

  it('onlyDigits tira espacos, tracos e letras', () => {
    expect(onlyDigits(' 12-34 5a6 ')).toBe('123456');
  });

  it('fillSlots escreve a partir da caixa; codigo inteiro comeca na primeira', () => {
    const empty = toSlots('', 6);
    expect(fillSlots(empty, 2, '78')).toEqual({ slots: ['', '', '7', '8', '', ''], lastIndex: 3 });
    expect(fillSlots(empty, 4, '789')).toEqual({ slots: ['', '', '', '', '7', '8'], lastIndex: 5 });
    expect(fillSlots(toSlots('99', 6), 3, '123456')).toEqual({
      slots: ['1', '2', '3', '4', '5', '6'],
      lastIndex: 5,
    });
  });

  it('typedDigits fica com o digito novo quando a caixa ja tinha um', () => {
    expect(typedDigits('37', '3')).toBe('7');
    expect(typedDigits('73', '3')).toBe('7');
    expect(typedDigits('33', '3')).toBe('3');
    expect(typedDigits('7', '')).toBe('7');
    expect(typedDigits('123456', '1')).toBe('123456');
    expect(typedDigits('a', '')).toBe('');
  });
});

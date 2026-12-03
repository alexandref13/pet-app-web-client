import { ApiError } from '@/data/datasource/api-error';

import { applyApiFieldErrors } from '@/shared/helpers/apply-api-field-errors';

describe('applyApiFieldErrors', () => {
  it('deve aplicar cada detail no campo correspondente do formulario', () => {
    const setError = vi.fn();
    const error = new ApiError({
      status: 422,
      code: 'VALIDATION_ERROR',
      message: 'Alguns campos estão inválidos.',
      details: [
        { field: 'name', message: 'Informe o nome.' },
        { field: 'email', message: 'Informe um e-mail válido.' },
        { field: 'address.zip_code', message: 'Informe o CEP com 8 dígitos, sem máscara.' },
      ],
    });

    expect(applyApiFieldErrors(error, setError)).toBe(true);
    expect(setError).toHaveBeenCalledWith('name', { type: 'server', message: 'Informe o nome.' });
    expect(setError).toHaveBeenCalledWith('email', { type: 'server', message: 'Informe um e-mail válido.' });
    expect(setError).toHaveBeenCalledWith('address.zipCode', {
      type: 'server',
      message: 'Informe o CEP com 8 dígitos, sem máscara.',
    });
  });

  it('deve retornar false sem details ou para erro que nao e ApiError', () => {
    const setError = vi.fn();

    expect(applyApiFieldErrors(new ApiError({ status: 401, code: 'UNAUTHORIZED', message: 'x' }), setError)).toBe(false);
    expect(applyApiFieldErrors(new Error('x'), setError)).toBe(false);
    expect(setError).not.toHaveBeenCalled();
  });

  it('deve ignorar details que nao mapeiam para um campo conhecido e devolver false', () => {
    const setError = vi.fn();
    const error = new ApiError({
      status: 422,
      code: 'VALIDATION_ERROR',
      message: 'Dados inválidos.',
      details: [{ field: 'address', message: 'Endereço incompleto.' }],
    });

    expect(applyApiFieldErrors(error, setError, ['email', 'address.zipCode'])).toBe(false);
    expect(setError).not.toHaveBeenCalled();
  });

  it('deve aplicar so os details conhecidos quando ha campos conhecidos', () => {
    const setError = vi.fn();
    const error = new ApiError({
      status: 422,
      code: 'VALIDATION_ERROR',
      message: 'Dados inválidos.',
      details: [
        { field: 'address', message: 'Endereço incompleto.' },
        { field: 'address.zip_code', message: 'CEP inválido.' },
      ],
    });

    expect(applyApiFieldErrors(error, setError, ['address.zipCode'])).toBe(true);
    expect(setError).toHaveBeenCalledTimes(1);
    expect(setError).toHaveBeenCalledWith('address.zipCode', { type: 'server', message: 'CEP inválido.' });
  });

  it('deve mapear um detail com indice de lista para o campo da lista (available_weekdays[0])', () => {
    const setError = vi.fn();
    const error = new ApiError({
      status: 422,
      code: 'VALIDATION_ERROR',
      message: 'Alguns campos estão inválidos.',
      details: [{ field: 'available_weekdays[0]', message: 'Dia da semana inválido.' }],
    });

    expect(applyApiFieldErrors(error, setError, ['name', 'availableWeekdays'])).toBe(true);
    expect(setError).toHaveBeenCalledWith('availableWeekdays', { type: 'server', message: 'Dia da semana inválido.' });
  });

  it('nao deve aplicar um caminho indexado de campo desconhecido', () => {
    const setError = vi.fn();
    const error = new ApiError({
      status: 422,
      code: 'VALIDATION_ERROR',
      message: 'x',
      details: [{ field: 'other_list[2]', message: 'Inválido.' }],
    });

    expect(applyApiFieldErrors(error, setError, ['name', 'availableWeekdays'])).toBe(false);
    expect(setError).not.toHaveBeenCalled();
  });
});

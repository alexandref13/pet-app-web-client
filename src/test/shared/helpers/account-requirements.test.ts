import { ApiError } from '@/data/datasource/api-error';
import {
  missingRequirements,
  requirementsFromApiError,
  SERVER_REQUIREMENT_FALLBACK_MESSAGE,
} from '@/shared/helpers/account-requirements';

function requirementsError(details: { field: string; message: string }[], status = 403) {
  return new ApiError({
    status,
    code: 'ACCOUNT_REQUIREMENTS_NOT_MET',
    message: 'Complete seu cadastro para continuar.',
    details,
  });
}

const EMAIL_DETAIL = { field: 'email_verified', message: 'Confirme seu e-mail.' };
const PETS_DETAIL = { field: 'pets', message: 'Cadastre um pet.' };
const ADDRESS_DETAIL = { field: 'addresses', message: 'Cadastre um endereço de entrega.' };

describe('missingRequirements', () => {
  it.each([
    [{ isEmailVerified: false, petCount: 0 }, ['email', 'pet']],
    [{ isEmailVerified: true, petCount: 0 }, ['pet']],
    [{ isEmailVerified: false, petCount: 2 }, ['email']],
    [{ isEmailVerified: true, petCount: 1 }, []],
  ])('agendamento com %o falta %o', (state, expected) => {
    expect(missingRequirements('booking', state)).toEqual(expected);
  });
});

describe('requirementsFromApiError', () => {
  it('403 com os dois itens: na ordem fixa, sem pendencias do servidor', () => {
    expect(requirementsFromApiError(requirementsError([PETS_DETAIL, EMAIL_DETAIL]), 'booking')).toEqual({
      items: ['email', 'pet'],
      others: [],
    });
  });

  it('itens repetidos entram uma vez; campo desconhecido e addresses viram pendencias do servidor, sem repetir', () => {
    const error = requirementsError([
      ADDRESS_DETAIL,
      EMAIL_DETAIL,
      { field: 'vaccines', message: 'Envie a carteira de vacinação.' },
      EMAIL_DETAIL,
      { ...ADDRESS_DETAIL, message: 'Outra mensagem.' },
    ]);

    expect(requirementsFromApiError(error, 'booking')).toEqual({
      items: ['email'],
      others: [ADDRESS_DETAIL, { field: 'vaccines', message: 'Envie a carteira de vacinação.' }],
    });
  });

  it('pendencia do servidor sem mensagem ganha o texto generico', () => {
    expect(requirementsFromApiError(requirementsError([{ field: 'documents', message: '  ' }]), 'booking')).toEqual({
      items: [],
      others: [{ field: 'documents', message: SERVER_REQUIREMENT_FALLBACK_MESSAGE }],
    });
  });

  it.each([
    ['outro codigo 403', new ApiError({ status: 403, code: 'FORBIDDEN', message: 'Sem permissão.', details: [EMAIL_DETAIL] })],
    ['422', new ApiError({ status: 422, code: 'VALIDATION_ERROR', message: 'Dados inválidos.', details: [PETS_DETAIL] })],
    ['erro comum', new Error('ACCOUNT_REQUIREMENTS_NOT_MET')],
    ['nada', undefined],
  ])('%s devolve null', (_label, error) => {
    expect(requirementsFromApiError(error, 'booking')).toBeNull();
  });
});

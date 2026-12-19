import {
  readRequirementsLink,
  readRequirementsResume,
  SELECTION_MAX_KEYS,
  SELECTION_MAX_STRING_LENGTH,
  toRequirementsResumeState,
  toRequirementsSelection,
  toReturnOnlyLinkState,
  withoutRequirementsResume,
  type RequirementsResume,
} from '@/navigation/requirements-return';

const BOOKING_PATH = '/lojas/5e110000-0000-4000-8000-000000000001/agendar?servico=7c1d0000-0000-4000-8000-000000000002';

const resume: RequirementsResume = {
  action: 'booking',
  items: ['email', 'pet'],
  others: [{ field: 'addresses', message: 'Cadastre um endereço de entrega.' }],
  reportedAt: 1_766_000_000_000,
  leftAt: 1_766_000_005_000,
  selection: { serviceId: '7c1d0000-0000-4000-8000-000000000002', petId: null, note: 'Pelo curto', step: 2, express: false },
};

describe('requirements-return', () => {
  it('ida e volta validas preservam tudo (inclusive pendencias do servidor e reportedAt)', () => {
    const link = readRequirementsLink(JSON.parse(JSON.stringify({ returnTo: BOOKING_PATH, resume })));
    expect(link).toEqual({ returnTo: BOOKING_PATH, resume });

    const back = readRequirementsResume(JSON.parse(JSON.stringify(toRequirementsResumeState(resume))));
    expect(back).toEqual(resume);
  });

  it('sem reportedAt continua valido', () => {
    const withoutReport: RequirementsResume = { ...resume };
    delete withoutReport.reportedAt;
    expect(readRequirementsResume({ requirementsResume: withoutReport })).toEqual(withoutReport);
  });

  it.each([
    ['action desconhecida', { action: 'purchase' }],
    ['item desconhecido', { items: ['email', 'address'] }],
    ['item repetido', { items: ['pet', 'pet'] }],
    ['items nao e lista', { items: 'email' }],
    ['nenhuma linha', { items: [], others: [] }],
    ['pendencia sem mensagem', { others: [{ field: 'addresses', message: '' }] }],
    ['pendencia repetida', { others: [{ field: 'x', message: 'A.' }, { field: 'x', message: 'B.' }] }],
    ['pendencia com campo nao texto', { others: [{ field: 1, message: 'A.' }] }],
    ['leftAt ausente', { leftAt: undefined }],
    ['leftAt texto', { leftAt: '1766000005000' }],
    ['reportedAt negativo', { reportedAt: -1 }],
    ['reportedAt fracionado', { reportedAt: 1.5 }],
    ['selecao com objeto', { selection: { pet: { id: 'p1' } } }],
    ['selecao com lista', { selection: { ids: ['a'] } }],
    ['selecao lista', { selection: ['a'] }],
    ['selecao NaN', { selection: { step: Number.NaN } }],
    ['selecao com texto longo', { selection: { note: 'x'.repeat(SELECTION_MAX_STRING_LENGTH + 1) } }],
    [
      'selecao com chaves demais',
      { selection: Object.fromEntries(Array.from({ length: SELECTION_MAX_KEYS + 1 }, (_, i) => [`k${i}`, i])) },
    ],
  ])('resume adulterado (%s) → null', (_label, patch) => {
    const tampered = { ...resume, ...patch };
    expect(readRequirementsResume({ requirementsResume: tampered })).toBeNull();
    expect(readRequirementsLink({ returnTo: BOOKING_PATH, resume: tampered })).toBeNull();
  });

  it.each([
    ['fora da lista', '/confirmar-email'],
    ['outra origem', 'https://evil.example/lojas/1/agendar'],
    ['barra dupla', '//evil.example/lojas/1/agendar'],
    ['nao texto', 42],
    ['ausente', undefined],
  ])('returnTo %s → null', (_label, returnTo) => {
    expect(readRequirementsLink({ returnTo, resume })).toBeNull();
  });

  it('resume null = so voltar (Cadastrar outro pet do agendamento); returnTo continua validado', () => {
    expect(readRequirementsLink(JSON.parse(JSON.stringify(toReturnOnlyLinkState(BOOKING_PATH))))).toEqual({
      returnTo: BOOKING_PATH,
      resume: null,
    });
    expect(readRequirementsLink({ returnTo: '/confirmar-email', resume: null })).toBeNull();
    expect(readRequirementsLink({ returnTo: BOOKING_PATH })).toBeNull();
  });

  it.each([null, undefined, 'texto', 1, [], { requirementsResume: null }])('estado %o → null', (state) => {
    expect(readRequirementsResume(state)).toBeNull();
    expect(readRequirementsLink(state)).toBeNull();
  });

  it('selecao no limite (20 chaves, texto de 1000) e aceita', () => {
    const selection = Object.fromEntries(Array.from({ length: SELECTION_MAX_KEYS }, (_, i) => [`k${i}`, 'x'.repeat(SELECTION_MAX_STRING_LENGTH)]));
    expect(toRequirementsSelection(selection)).toEqual(selection);
  });

  it('withoutRequirementsResume mantem as outras chaves', () => {
    expect(withoutRequirementsResume({ requirementsResume: resume, from: '/pets' })).toEqual({ from: '/pets' });
    expect(withoutRequirementsResume({ requirementsResume: resume })).toBeNull();
    expect(withoutRequirementsResume(null)).toBeNull();
  });
});

import { readReturnPath, RETURNABLE_PATTERNS, toReturnPath, toSafeReturnPath } from '@/navigation/return-path';

const PET_ID = '3f2b8c1e-7d4a-4b9e-9c51-0a6d2e8f4b17';
const STORE_ID = '5e110000-0000-4000-8000-000000000001';

describe('return-path', () => {
  it('toReturnPath junta caminho e busca, sem o hash', () => {
    expect(toReturnPath({ pathname: '/pets', search: '?aba=2' })).toBe('/pets?aba=2');
    expect(toReturnPath({ pathname: '/', search: '' })).toBe('/');
  });

  it('as paginas de volta sao as do layout do site', () => {
    expect(RETURNABLE_PATTERNS).toEqual([
      '/',
      '/explorar',
      '/lojas/:storeId',
      '/lojas/:storeId/agendar',
      '/agenda',
      '/agenda/:appointmentId',
      '/agenda/:appointmentId/confirmado',
      '/pets',
      '/pets/novo',
      '/pets/:petId',
      '/pets/:petId/editar',
      '/conta',
      '/conta/perfil',
      '/conta/senha',
      '/conta/email',
      '/conta/email/codigo',
      '/conta/enderecos',
      '/conta/enderecos/novo',
      '/conta/enderecos/:addressId',
    ]);
  });

  it.each([
    ['/', '/'],
    ['/explorar', '/explorar'],
    ['/agenda?dia=2026-12-20', '/agenda?dia=2026-12-20'],
    ['/pets', '/pets'],
    ['/conta?aba=enderecos', '/conta?aba=enderecos'],
    ['/pets#topo', '/pets'],
    // WC-008: cadastro, ficha e edição do pet
    ['/pets/novo', '/pets/novo'],
    [`/pets/${PET_ID}`, `/pets/${PET_ID}`],
    [`/pets/${PET_ID}/editar`, `/pets/${PET_ID}/editar`],
    // WC-009: páginas da conta
    ['/conta/perfil', '/conta/perfil'],
    ['/conta/senha', '/conta/senha'],
    ['/conta/enderecos', '/conta/enderecos'],
    ['/conta/enderecos/novo', '/conta/enderecos/novo'],
    [`/conta/enderecos/${PET_ID}`, `/conta/enderecos/${PET_ID}`],
    // WC-004: perfil da loja e agendamento (a busca ?servico= vai junto)
    [`/lojas/${STORE_ID}`, `/lojas/${STORE_ID}`],
    [`/lojas/${STORE_ID}/agendar?servico=x`, `/lojas/${STORE_ID}/agendar?servico=x`],
    // WC-007: a aba Anteriores e um agendamento; WC-017: a página de confirmado
    ['/agenda?aba=anteriores', '/agenda?aba=anteriores'],
    [`/agenda/${PET_ID}`, `/agenda/${PET_ID}`],
    [`/agenda/${PET_ID}/confirmado`, `/agenda/${PET_ID}/confirmado`],
  ])('aceita %s → %s', (from, expected) => {
    expect(readReturnPath({ from })).toBe(expected);
  });

  it.each([
    ['nao texto', 42],
    ['nulo', null],
    ['objeto', { pathname: '/pets' }],
    ['vazio', ''],
    ['relativo', 'pets'],
    ['protocolo relativo', '//evil.com'],
    ['protocolo relativo com caminho', '//evil.com/pets'],
    ['barra invertida', '/\\evil.com'],
    ['tab que vira //', '/\t/evil.com'],
    ['outra origem', 'https://evil.com/pets'],
    ['javascript:', 'javascript:alert(1)'],
    ['entrar', '/entrar'],
    ['criar conta', '/criar-conta'],
    ['esqueci a senha', '/esqueci-senha'],
    ['codigo da senha', '/esqueci-senha/codigo'],
    ['confirmar e-mail', '/confirmar-email'],
    ['desconhecido', '/qualquer'],
    ['subcaminho desconhecido', '/pets/x/y'],
    ['subcaminho da edicao', `/pets/${PET_ID}/editar/x`],
    ['subcaminho do endereco', `/conta/enderecos/${PET_ID}/x`],
    ['subcaminho da conta desconhecido', '/conta/x/y'],
    ['ficha com outro protocolo', `//evil.com/pets/${PET_ID}`],
    ['subcaminho da loja desconhecido', `/lojas/${STORE_ID}/x`],
    ['lojas sem id', '/lojas'],
  ])('rejeita %s', (_label, from) => {
    expect(readReturnPath({ from })).toBeNull();
  });

  it.each([null, undefined, 'texto', 1, []])('estado sem objeto (%j) nao tem volta', (state) => {
    expect(readReturnPath(state)).toBeNull();
  });

  it('toSafeReturnPath valida o valor direto (returnTo de Confirmar e-mail)', () => {
    expect(toSafeReturnPath('/pets')).toBe('/pets');
    expect(toSafeReturnPath('//evil.com')).toBeNull();
    expect(toSafeReturnPath(undefined)).toBeNull();
  });
});

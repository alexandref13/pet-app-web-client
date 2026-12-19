import { readReturnPath, RETURNABLE_PATTERNS, toReturnPath, toSafeReturnPath } from '@/navigation/return-path';

describe('return-path', () => {
  it('toReturnPath junta caminho e busca, sem o hash', () => {
    expect(toReturnPath({ pathname: '/pets', search: '?aba=2' })).toBe('/pets?aba=2');
    expect(toReturnPath({ pathname: '/', search: '' })).toBe('/');
  });

  it('as paginas de volta sao as do layout do site', () => {
    expect(RETURNABLE_PATTERNS).toEqual(['/', '/explorar', '/agenda', '/pets', '/conta']);
  });

  it.each([
    ['/', '/'],
    ['/explorar', '/explorar'],
    ['/agenda?dia=2026-12-20', '/agenda?dia=2026-12-20'],
    ['/pets', '/pets'],
    ['/conta?aba=enderecos', '/conta?aba=enderecos'],
    ['/pets#topo', '/pets'],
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

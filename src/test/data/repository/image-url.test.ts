import { toImageUrl } from '@/data/repository/image-url';

const ID = '7e5d1b2a-4c3f-4b8e-9a01-2f6d8c0b5e11';

describe('toImageUrl', () => {
  it('reescreve a URL absoluta do backend para a base da API da mesma origem', () => {
    expect(toImageUrl(`http://localhost:8080/images/${ID}`, '/api')).toBe(`/api/images/${ID}`);
  });

  it('ignora host e porta, aceita https e UUID em maiusculas', () => {
    const upper = ID.toUpperCase();

    expect(toImageUrl(`https://painel.example:8443/images/${upper}`, '/api')).toBe(`/api/images/${upper}`);
  });

  it('descarta query e hash e nunca acrescenta query string', () => {
    const result = toImageUrl(`http://localhost:8080/images/${ID}?x=1#y`, '/api');

    expect(result).toBe(`/api/images/${ID}`);
    expect(result).not.toContain('?');
  });

  it('usa o prefixo da API como veio', () => {
    expect(toImageUrl(`http://localhost:8080/images/${ID}`, '/painel/api')).toBe(`/painel/api/images/${ID}`);
  });

  it('API com URL sem esquema (//host): trata como absoluta e nao reescreve', () => {
    const url = `http://localhost:8080/images/${ID}`;

    expect(toImageUrl(url, '//api.example.com')).toBe(url);
  });

  it('null continua null', () => {
    expect(toImageUrl(null, '/api')).toBeNull();
  });

  it('API absoluta (outra origem): nada e reescrito', () => {
    const url = `http://localhost:8080/images/${ID}`;

    expect(toImageUrl(url, 'https://api.example.com')).toBe(url);
  });

  it.each([
    ['ja reescrita', `/api/images/${ID}`],
    ['relativa sem /api', `/images/${ID}`],
    ['id que nao e UUID', 'http://localhost:8080/images/img-1'],
    ['UUID com caractere fora do hex', 'http://localhost:8080/images/7e5d1b2a-4c3f-4b8e-9a01-2f6d8c0b5e1g'],
    ['subcaminho depois do UUID', `http://localhost:8080/images/${ID}/x`],
    ['prefixo antes de /images', `http://localhost:8080/foo/images/${ID}`],
    ['/images/ vazio', 'http://localhost:8080/images/'],
    ['foto externa', 'https://picsum.photos/seed/pet/400/400'],
    ['vazia', ''],
    ['texto que nao e URL', 'not a url'],
    ['ftp', `ftp://h/images/${ID}`],
    ['javascript', `javascript:/images/${ID}`],
  ])('devolve igual: %s', (_name, url) => {
    expect(toImageUrl(url, '/api')).toBe(url);
  });

  it('nunca lanca', () => {
    for (const value of ['http://', 'http://[', '//', '\u0000', 'http://%zz/images/x']) {
      expect(() => toImageUrl(value, '/api')).not.toThrow();
    }
  });
});

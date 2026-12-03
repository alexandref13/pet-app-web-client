import type { Breadcrumb, Event } from '@sentry/react';

import { scrubBreadcrumb, scrubEvent, scrubText, scrubUrl, scrubValue } from '@/app/adapters/sentry/scrub-event';

describe('scrubText', () => {
  it.each([
    ['e-mail', 'falha para maria.silva+a@exemplo.com.br agora', 'falha para [email] agora'],
    ['celular sem mascara', 'tel 11987654321 ok', 'tel [phone] ok'],
    ['celular com mascara', 'tel (11) 98765-4321 ok', 'tel [phone] ok'],
    ['celular com espacos', 'tel 11 98765 4321 ok', 'tel [phone] ok'],
    ['celular com DDI', 'tel +55 11 98765-4321 ok', 'tel [phone] ok'],
    ['fixo', 'tel 1132654321 ok', 'tel [phone] ok'],
    ['JWT', 'token eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.c2lnbmF0dXJl fim', 'token [jwt] fim'],
    ['Bearer', 'Authorization: Bearer abc.def', 'Authorization: Bearer [token]'],
    ['senha temporaria', 'senha h7KQm2xRb9TzPw4a criada', 'senha [secret] criada'],
  ])('deve mascarar %s', (_name, input, expected) => {
    expect(scrubText(input)).toBe(expected);
  });

  it('deve mascarar token opaco de 43 caracteres isolado', () => {
    const token = 'k3Jd9_Xw-Qz1L0pR7sT4uVb8nM2cY5aF6hG9iE3oPqA';
    expect(token).toHaveLength(43);

    expect(scrubText(`refresh ${token} falhou`)).toBe('refresh [token] falhou');
  });

  it.each([
    '3f2a9c1e-7b4d-4e8a-9f10-2c5d6e7f8a9b',
    '2026-11-26T12:00:00Z',
    'HTTP 503',
    'MERCHANT_PERMISSION_REQUIRED',
    'Ocorreu um erro inesperado. Tente novamente mais tarde.',
    'Failed to fetch dynamically imported module: /assets/AgendaPage-hIAa9Xbg.js',
  ])('deve manter %s intacto', (text) => {
    expect(scrubText(text)).toBe(text);
  });
});

describe('scrubText (casos que devem ficar intactos)', () => {
  it.each([
    ['16 caracteres com 0', 'h7KQm2xRb9TzPw40'],
    ['16 caracteres com 1', 'h7KQm2xRb9TzPw41'],
    ['16 caracteres com l', 'h7KQm2xRb9TzPw4l'],
    ['16 caracteres com I', 'h7KQm2xRb9TzPw4I'],
    ['16 caracteres com O', 'h7KQm2xRb9TzPw4O'],
    ['16 caracteres com o', 'h7KQm2xRb9TzPw4o'],
    ['15 caracteres do alfabeto', 'h7KQm2xRb9TzPw4'],
    ['17 caracteres do alfabeto', 'h7KQm2xRb9TzPw4aK'],
    ['UUID dentro de um caminho', '/produtos/3f2a9c1e-7b4d-4e8a-9f10-2c5d6e7f8a9b/editar'],
    ['UUID em maiusculas', '3F2A9C1E-7B4D-4E8A-9F10-2C5D6E7F8A9B'],
  ])('mantem %s', (_name, text) => {
    expect(scrubText(text)).toBe(text);
  });
});

describe('scrubValue (ids de diagnostico)', () => {
  it('contexts.trace do SDK passa intacto (trace_id de 32 hex, span_id de 16 hex sem 0 e 1)', () => {
    const trace = { trace: { trace_id: 'a3f9c2b5d7e4a68b9c8d7e6f5a4b3c2d', span_id: 'b9c8d7e6f5a4b3c2', parent_span_id: 'a3f9c2b5d7e4a68b' } };

    expect(scrubValue(trace)).toEqual(trace);
  });

  it('o mesmo valor sob outra chave continua mascarado', () => {
    expect(scrubValue({ note: '3f9a2c5b7d2e4a68' })).toEqual({ note: '[secret]' });
    expect(scrubValue({ note: 'a3f9c2b5d7e4a68b9c8d7e6f5a4b3c2d' })).toEqual({ note: '[token]' });
  });

  it('trace_id que nao e hex continua passando pelo scrubber', () => {
    expect(scrubValue({ trace_id: 'maria@x.com' })).toEqual({ trace_id: '[email]' });
  });
});

describe('scrubUrl', () => {
  it('mantem origem e caminho de URL absoluta, sem query nem hash', () => {
    expect(scrubUrl('https://app.exemplo.com/produtos?q=maria@x.com#a')).toBe('https://app.exemplo.com/produtos');
  });

  it('mantem so o caminho de URL relativa', () => {
    expect(scrubUrl('/produtos?q=maria@x.com#a')).toBe('/produtos');
  });

  it('URL invalida vira [url]', () => {
    expect(scrubUrl('http://')).toBe('[url]');
  });
});

describe('scrubValue', () => {
  it('mascara strings aninhadas e mantem numeros, booleanos e null', () => {
    expect(scrubValue({ a: { b: ['x@y.com', 3, true, null] } })).toEqual({ a: { b: ['[email]', 3, true, null] } });
  });

  it.each([
    ['email', { form: { email: 'x' } }, { form: { email: '[Filtered]' } }],
    ['password', { password: 'p' }, { password: '[Filtered]' }],
    ['temporary_password', { temporary_password: 'p' }, { temporary_password: '[Filtered]' }],
    ['Authorization', { Authorization: 'Bearer x' }, { Authorization: '[Filtered]' }],
    ['special_care', { pet: { special_care: 'alergia' } }, { pet: { special_care: '[Filtered]' } }],
    ['profundidade 4', { a: { b: { c: { phone: '1' } } } }, { a: { b: { c: { phone: '[Filtered]' } } } }],
  ])('filtra a chave sensivel %s', (_name, input, expected) => {
    expect(scrubValue(input)).toEqual(expected);
  });

  it('trunca acima de 6 niveis', () => {
    const deep = { l1: { l2: { l3: { l4: { l5: { l6: { l7: 'x' } } } } } } };

    expect(scrubValue(deep)).toEqual({ l1: { l2: { l3: { l4: { l5: { l6: '[Truncated]' } } } } } });
  });
});

describe('scrubBreadcrumb', () => {
  it.each(['ui.click', 'console', 'fetch', 'xhr'])('descarta a categoria %s', (category) => {
    expect(scrubBreadcrumb({ category, message: 'x' })).toBeNull();
  });

  it('navegacao fica so com o caminho em from e to', () => {
    const breadcrumb: Breadcrumb = {
      category: 'navigation',
      data: { from: '/agenda', to: '/produtos?q=maria@x.com#a' },
    };

    expect(scrubBreadcrumb(breadcrumb)).toMatchObject({ category: 'navigation', data: { from: '/agenda', to: '/produtos' } });
  });
});

describe('scrubEvent', () => {
  const frames = [{ filename: '/assets/index-abc.js', function: 'a', lineno: 10, colno: 5 }];

  function makeEvent(): Event {
    return {
      message: 'erro com maria@x.com',
      logentry: { message: 'tel %s', params: ['11987654321'] },
      exception: { values: [{ type: 'Error', value: 'falhou para 11987654321', stacktrace: { frames } }] },
      breadcrumbs: [
        { category: 'ui.click', message: 'botao' },
        { category: 'navigation', data: { from: '/a', to: '/b?q=1' } },
      ],
      extra: { dados: { email: 'a@b.com', nota: 'a@b.com' } },
      contexts: { api_error: { trace_id: '3f9a2c5b7d2e4a68', token: 'x' } },
      tags: { source: 'query', query_root: 'products' },
      request: {
        url: 'https://app.exemplo.com/produtos?q=maria#x',
        query_string: 'q=maria',
        cookies: { a: 'b' },
        data: 'corpo',
        headers: { 'User-Agent': 'UA', Cookie: 'a=b', Referer: 'https://app.exemplo.com/?q=1' },
      },
      user: { id: 'uuid-1', email: 'a@b.com', ip_address: '1.2.3.4' },
    };
  }

  it('mascara texto e campos estruturados', () => {
    const scrubbed = scrubEvent(makeEvent());

    expect(scrubbed.message).toBe('erro com [email]');
    expect(scrubbed.logentry).toEqual({ message: 'tel %s', params: ['[phone]'] });
    expect(scrubbed.exception?.values?.[0]?.value).toBe('falhou para [phone]');
    expect(scrubbed.extra).toEqual({ dados: { email: '[Filtered]', nota: '[email]' } });
    expect(scrubbed.contexts).toEqual({ api_error: { trace_id: '3f9a2c5b7d2e4a68', token: '[Filtered]' } });
    expect(scrubbed.tags).toEqual({ source: 'query', query_root: 'products' });
  });

  it('breadcrumbs: so navegacao e sem query', () => {
    expect(scrubEvent(makeEvent()).breadcrumbs).toEqual([
      { category: 'navigation', data: { from: '/a', to: '/b' }, message: undefined },
    ]);
  });

  it('request: URL sem query, sem cookies/dados/query_string e so User-Agent nos cabecalhos', () => {
    expect(scrubEvent(makeEvent()).request).toEqual({
      url: 'https://app.exemplo.com/produtos',
      headers: { 'User-Agent': 'UA' },
    });
  });

  it('user: so o id; sem id some', () => {
    expect(scrubEvent(makeEvent()).user).toEqual({ id: 'uuid-1' });
    expect(scrubEvent({ user: { email: 'a@b.com' } })).not.toHaveProperty('user');
  });

  it.each([
    ['e-mail', 'falhou para maria@x.com', 'falhou para [email]'],
    ['telefone', 'falhou para (11) 98765-4321', 'falhou para [phone]'],
    ['JWT', 'falhou eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.c2lnbmF0dXJl', 'falhou [jwt]'],
    ['Bearer', 'falhou Bearer abc.def', 'falhou Bearer [token]'],
    ['token opaco', 'falhou k3Jd9_Xw-Qz1L0pR7sT4uVb8nM2cY5aF6hG9iE3oPqA', 'falhou [token]'],
    ['senha temporaria', 'falhou h7KQm2xRb9TzPw4a', 'falhou [secret]'],
  ])('mascara %s em exception.values[].value, breadcrumb message e contexts aninhado', (_name, input, expected) => {
    const scrubbed = scrubEvent<Event>({
      exception: { values: [{ type: 'Error', value: input }] },
      breadcrumbs: [{ category: 'navigation', message: input, data: { from: '/a', to: '/b' } }],
      contexts: { app: { detalhe: { texto: input } } },
    });

    expect(scrubbed.exception?.values?.[0]?.value).toBe(expected);
    expect(scrubbed.breadcrumbs?.[0]?.message).toBe(expected);
    expect(scrubbed.contexts).toEqual({ app: { detalhe: { texto: expected } } });
  });

  it('nao altera os frames da pilha', () => {
    expect(scrubEvent(makeEvent()).exception?.values?.[0]?.stacktrace?.frames).toEqual(frames);
  });
});

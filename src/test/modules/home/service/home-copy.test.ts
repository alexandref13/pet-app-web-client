import { greetingFor } from '@/modules/home/service/home-copy';

describe('greetingFor', () => {
  it.each([
    ['Ana', 'Olá, Ana!'],
    ['', 'Olá!'],
  ])('%j → %s', (name, greeting) => {
    expect(greetingFor(name)).toBe(greeting);
  });
});

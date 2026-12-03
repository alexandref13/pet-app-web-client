import { render } from '@testing-library/react';

import App from '@/app/App';
import { installMatchMedia } from '@/test/support/match-media';

// O roteador não importa aqui: o que conta é o App aplicar o tema em qualquer tela (splash, login, porteiro)
vi.mock('@/navigation/RootRouter', () => ({ RootRouter: () => <p>telas</p> }));
vi.mock('@/app/setup-session-bridge', () => ({ setupSessionBridge: () => undefined }));
vi.mock('@/app/setup-session-sync', () => ({ setupSessionSync: () => undefined }));

describe('App — tema (WEB-018)', () => {
  afterEach(() => {
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.style.colorScheme = '';
  });

  it('aplica o tema salvo no <html> ao montar, antes de qualquer tela depender de login', () => {
    localStorage.setItem('petapp.theme', 'dark');

    render(<App />);

    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(document.documentElement.style.colorScheme).toBe('dark');
  });

  it('"Sistema" segue o aparelho escuro', () => {
    const media = installMatchMedia({ width: 1440, prefersDark: true });

    render(<App />);

    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    media.restore();
  });
});

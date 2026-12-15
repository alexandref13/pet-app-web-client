import { render } from '@testing-library/react';

import App from '@/app/App';

// O roteador não importa aqui: o que conta é o App nunca pôr tema escuro no <html> (WC-014: só claro)
vi.mock('@/navigation/RootRouter', () => ({ RootRouter: () => <p>telas</p> }));
vi.mock('@/app/setup-session-bridge', () => ({ setupSessionBridge: () => undefined }));
vi.mock('@/app/setup-session-sync', () => ({ setupSessionSync: () => undefined }));

describe('App — só tema claro (WC-014)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('com petapp.theme=dark antigo no navegador e o aparelho escuro, o <html> fica sem data-theme', () => {
    localStorage.setItem('petapp.theme', 'dark');
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({
        matches: query.includes('dark'),
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })),
    );

    render(<App />);

    expect(document.documentElement).not.toHaveAttribute('data-theme');
    expect(document.documentElement.style.colorScheme).toBe('');
  });
});

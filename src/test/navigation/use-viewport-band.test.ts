import { renderHook } from '@testing-library/react';

import { useViewportBand } from '@/navigation/use-viewport-band';
import { installMatchMedia, type MatchMediaControl } from '@/test/support/match-media';

describe('useViewportBand', () => {
  let media: MatchMediaControl | null = null;

  afterEach(() => {
    media?.restore();
    media = null;
  });

  it('sem matchMedia (jsdom) vale a faixa larga', () => {
    const { result } = renderHook(() => useViewportBand());

    expect(result.current).toBe('wide');
  });

  it.each([
    [375, 'narrow'],
    [767, 'narrow'],
    [767.98, 'narrow'],
    [768, 'medium'],
    [1024, 'medium'],
    [1199.98, 'medium'],
    [1200, 'wide'],
    [1440, 'wide'],
  ] as const)('%s px é a faixa %s', (width, band) => {
    media = installMatchMedia({ width });

    const { result } = renderHook(() => useViewportBand());

    expect(result.current).toBe(band);
  });

  it('acompanha o redimensionamento da janela', () => {
    media = installMatchMedia({ width: 1440 });
    const { result } = renderHook(() => useViewportBand());

    media.setWidth(1000);
    expect(result.current).toBe('medium');

    media.setWidth(500);
    expect(result.current).toBe('narrow');

    media.setWidth(1300);
    expect(result.current).toBe('wide');
  });
});

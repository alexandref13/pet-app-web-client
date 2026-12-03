import { matchesMediaQuery, subscribeMediaQuery } from '@/shared/utils/media-query';
import { installMatchMedia } from '@/test/support/match-media';

describe('media-query', () => {
  it('sem matchMedia não casa e escutar não faz nada', () => {
    expect(typeof window.matchMedia).not.toBe('function');

    expect(matchesMediaQuery('(min-width: 1200px)')).toBe(false);
    const stop = subscribeMediaQuery('(min-width: 1200px)', vi.fn());
    expect(() => stop()).not.toThrow();
  });

  it('com matchMedia lê o estado e avisa nas mudanças até cancelar', () => {
    const media = installMatchMedia({ width: 1000 });
    const onChange = vi.fn();

    expect(matchesMediaQuery('(min-width: 1200px)')).toBe(false);
    const stop = subscribeMediaQuery('(min-width: 1200px)', onChange);

    media.setWidth(1300);
    expect(matchesMediaQuery('(min-width: 1200px)')).toBe(true);
    expect(onChange).toHaveBeenCalledTimes(1);

    stop();
    media.setWidth(900);
    expect(onChange).toHaveBeenCalledTimes(1);
    media.restore();
  });
});

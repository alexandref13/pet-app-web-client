import type { MouseEvent } from 'react';

import { isPlainLeftClick } from '@/shared/helpers/is-plain-left-click';

type ClickFields = Pick<MouseEvent<HTMLAnchorElement>, 'button' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey'>;

const PLAIN: ClickFields = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false };

function click(fields: Partial<ClickFields>): MouseEvent<HTMLAnchorElement> {
  return { ...PLAIN, ...fields } as MouseEvent<HTMLAnchorElement>;
}

describe('isPlainLeftClick', () => {
  it('clique simples com o botao principal', () => {
    expect(isPlainLeftClick(click({}))).toBe(true);
  });

  it.each([
    ['Ctrl', { ctrlKey: true }],
    ['Cmd', { metaKey: true }],
    ['Shift', { shiftKey: true }],
    ['Alt', { altKey: true }],
    ['botao do meio', { button: 1 }],
    ['botao direito', { button: 2 }],
  ] as const)('%s: o navegador segue o href', (_name, fields) => {
    expect(isPlainLeftClick(click(fields))).toBe(false);
  });
});

import { readFileSync } from 'node:fs';

import { PHOTO_PREVIEW_SIZE_PX, THUMBNAIL_SIZE_PX } from '@/shared/theme/image-sizes';

// O Vitest troca o CSS por texto vazio (inclusive com ?raw), então o arquivo é lido do disco (o teste roda na raiz do projeto)
const tokens = readFileSync('src/shared/theme/tokens.css', 'utf8');

describe('image-sizes', () => {
  it('as constantes sao iguais aos tokens de CSS', () => {
    expect(tokens).toContain('--thumbnail-size: 48px;');
    expect(tokens).toContain('--photo-preview-size: 160px;');
    expect(THUMBNAIL_SIZE_PX).toBe(48);
    expect(PHOTO_PREVIEW_SIZE_PX).toBe(160);
  });

  it('o valor lido do token acompanha a constante', () => {
    const read = (name: string) => Number(new RegExp(`${name}:\\s*(\\d+)px`).exec(tokens)?.[1]);

    expect(read('--thumbnail-size')).toBe(THUMBNAIL_SIZE_PX);
    expect(read('--photo-preview-size')).toBe(PHOTO_PREVIEW_SIZE_PX);
  });
});

import { readFileSync } from 'node:fs';

import {
  AVATAR_LG_SIZE_PX,
  PET_AVATAR_SIZE_PX,
  PHOTO_PREVIEW_SIZE_PX,
  STORE_COVER_HEIGHT_PX,
  STORE_PROFILE_COVER_HEIGHT_PX,
  THUMBNAIL_SIZE_PX,
} from '@/shared/theme/image-sizes';

// O Vitest troca o CSS por texto vazio (inclusive com ?raw), então o arquivo é lido do disco (o teste roda na raiz do projeto)
const tokens = readFileSync('src/shared/theme/tokens.css', 'utf8');

describe('image-sizes', () => {
  it('as constantes sao iguais aos tokens de CSS', () => {
    expect(tokens).toContain('--thumbnail-size: 48px;');
    expect(tokens).toContain('--photo-preview-size: 160px;');
    expect(THUMBNAIL_SIZE_PX).toBe(48);
    expect(PHOTO_PREVIEW_SIZE_PX).toBe(160);
    expect(tokens).toContain('--pet-avatar-size: 64px;');
    expect(PET_AVATAR_SIZE_PX).toBe(64);
    expect(tokens).toContain('--avatar-lg-size: 72px;');
    expect(AVATAR_LG_SIZE_PX).toBe(72);
  });

  it('o valor lido do token acompanha a constante', () => {
    const read = (name: string) => Number(new RegExp(`${name}:\\s*(\\d+)px`).exec(tokens)?.[1]);

    expect(read('--thumbnail-size')).toBe(THUMBNAIL_SIZE_PX);
    expect(read('--photo-preview-size')).toBe(PHOTO_PREVIEW_SIZE_PX);
    expect(read('--pet-avatar-size')).toBe(PET_AVATAR_SIZE_PX);
    expect(read('--avatar-lg-size')).toBe(AVATAR_LG_SIZE_PX);
    expect(read('--store-cover-height')).toBe(STORE_COVER_HEIGHT_PX);
    expect(STORE_COVER_HEIGHT_PX).toBe(132);
    expect(read('--store-profile-cover-height')).toBe(STORE_PROFILE_COVER_HEIGHT_PX);
    expect(STORE_PROFILE_COVER_HEIGHT_PX).toBe(160);
  });
});

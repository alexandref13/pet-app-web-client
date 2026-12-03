import { MAX_IMAGE_BYTES } from '@/data/models/image';
import {
  IMAGE_TOO_LARGE_MESSAGE,
  UNSUPPORTED_IMAGE_MESSAGE,
  validateImageFile,
} from '@/shared/validation/image-file';
import { makeImageFile } from '@/test/support/images';

describe('validateImageFile', () => {
  it('deve aceitar exatamente 10 MB', () => {
    expect(validateImageFile(makeImageFile({ size: MAX_IMAGE_BYTES }))).toBe(true);
  });

  it('deve recusar 1 byte a mais que 10 MB', () => {
    expect(validateImageFile(makeImageFile({ size: MAX_IMAGE_BYTES + 1 }))).toBe(IMAGE_TOO_LARGE_MESSAGE);
  });

  it.each(['image/gif', 'application/pdf'])('deve recusar o tipo %s', (type) => {
    expect(validateImageFile(makeImageFile({ type }))).toBe(UNSUPPORTED_IMAGE_MESSAGE);
  });

  it.each(['image/jpeg', 'image/png', 'image/webp'])('deve aceitar o tipo %s', (type) => {
    expect(validateImageFile(makeImageFile({ type }))).toBe(true);
  });

  it('deve aceitar tipo vazio (o backend confere os bytes)', () => {
    expect(validateImageFile(makeImageFile({ type: '' }))).toBe(true);
  });
});

import type { ImageDto } from '@/data/dtos/image-dto';

export const imageDto: ImageDto = {
  id: 'img-new',
  url: 'http://localhost:8080/images/img-new',
  content_type: 'image/webp',
  width: 800,
  height: 600,
  size_bytes: 1000,
  original_size_bytes: 2000,
  created_at: '2026-01-02T00:00:00Z',
};

// File de teste; com `size` força o tamanho (sem alocar megabytes)
export function makeImageFile({
  size,
  type = 'image/png',
  name = 'foto.png',
}: { size?: number; type?: string; name?: string } = {}): File {
  const file = new File(['x'], name, { type });
  if (size !== undefined) Object.defineProperty(file, 'size', { value: size });
  return file;
}

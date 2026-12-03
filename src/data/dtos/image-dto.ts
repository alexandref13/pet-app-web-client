// POST /images (images.md)
export type ImageDto = {
  id: string;
  url: string;
  content_type: string;
  width: number;
  height: number;
  size_bytes: number;
  original_size_bytes: number;
  created_at: string;
};

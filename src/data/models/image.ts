export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export type UploadedImage = { id: string; url: string };

// keep omite o campo; remove envia null; replace envia o id do upload
export type PhotoChange = { type: 'keep' } | { type: 'remove' } | { type: 'replace'; file: File };

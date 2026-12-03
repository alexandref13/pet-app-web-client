import { sessionRepository } from '@/data/repository/session-repository';

let isSetUp = false;

// Sincroniza login/logout entre abas (evento "storage"); idempotente
export function setupSessionSync(): void {
  if (isSetUp) return;
  isSetUp = true;
  sessionRepository.startCrossTabSync();
}

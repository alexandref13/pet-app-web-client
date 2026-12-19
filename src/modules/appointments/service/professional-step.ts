import type { ProfessionalChoice } from '@/store/use-booking-draft-store';

import type { ServiceProfessionals } from '../data/models/professional';

// Depois do pet: ou o tutor escolhe o profissional, ou o passo é pulado com esta escolha (MOB-021)
export type ProfessionalStep = { kind: 'choose' } | { kind: 'skip'; professional: ProfessionalChoice };

const SKIP_WITHOUT_CHOICE: ProfessionalStep = { kind: 'skip', professional: { kind: 'none' } };

// null = a lista falhou sem cache: o fluxo segue como sempre (o servidor atribui, API-023 D4).
// ON com 1 = escolhido sozinho; ON com 0 ou 2+ = escolher (0 vira o estado vazio)
export function resolveProfessionalStep(result: ServiceProfessionals | null): ProfessionalStep {
  if (!result || result.mode === 'OFF') return SKIP_WITHOUT_CHOICE;
  if (result.items.length === 1) {
    const [only] = result.items;
    return { kind: 'skip', professional: { kind: 'chosen', id: only.id, name: only.name } };
  }
  return { kind: 'choose' };
}

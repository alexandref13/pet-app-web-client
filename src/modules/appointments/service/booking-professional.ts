import { nameInitials } from '@/shared/utils/initials';
import type { ProfessionalChoice } from '@/store/use-booking-draft-store';

import type { Professional, ServiceProfessionals } from '../data/models/professional';

export const NO_PREFERENCE_LABEL = 'Sem preferência';
export const NO_PREFERENCE_SUBTITLE = 'Qualquer profissional disponível';
// Valor do rádio "Sem preferência" (ids reais são UUID: nunca colidem)
export const NO_PREFERENCE_VALUE = 'any';

export type ProfessionalOptionView = {
  value: string;
  label: string;
  subtitle: string | null;
  photoUrl: string | null;
  initials: string;
  isNoPreference: boolean;
  choice: ProfessionalChoice;
};

function toProfessionalOption(professional: Professional): ProfessionalOptionView {
  return {
    value: professional.id,
    label: professional.name,
    subtitle: null,
    photoUrl: professional.imageUrl,
    initials: nameInitials(professional.name),
    isNoPreference: false,
    choice: { kind: 'chosen', id: professional.id, name: professional.name },
  };
}

const NO_PREFERENCE_OPTION: ProfessionalOptionView = {
  value: NO_PREFERENCE_VALUE,
  label: NO_PREFERENCE_LABEL,
  subtitle: NO_PREFERENCE_SUBTITLE,
  photoUrl: null,
  initials: '',
  isNoPreference: true,
  choice: { kind: 'any' },
};

// "Sem preferência" só com 2+ profissionais, primeiro; depois a ordem do servidor
export function toProfessionalOptions(data: ServiceProfessionals | undefined): ProfessionalOptionView[] {
  if (!data || data.mode !== 'ON') return [];
  const options = data.items.map(toProfessionalOption);
  return data.items.length >= 2 ? [NO_PREFERENCE_OPTION, ...options] : options;
}

// Valor do rádio marcado para a escolha do rascunho ('' = nenhum)
export function professionalOptionValue(choice: ProfessionalChoice | null): string {
  if (choice?.kind === 'chosen') return choice.id;
  if (choice?.kind === 'any') return NO_PREFERENCE_VALUE;
  return '';
}

// Só o profissional escolhido vai para a API (professional_id); "any" e "none" não mandam nada
export function professionalIdOf(choice: ProfessionalChoice | null): string | null {
  return choice?.kind === 'chosen' ? choice.id : null;
}

// Valor da linha "Profissional" do resumo; sem linha para "none"
export function professionalSummaryValue(choice: ProfessionalChoice | null): string | null {
  if (choice?.kind === 'chosen') return choice.name;
  if (choice?.kind === 'any') return NO_PREFERENCE_LABEL;
  return null;
}

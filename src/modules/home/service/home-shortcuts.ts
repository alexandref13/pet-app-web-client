import { paths } from '@/navigation/paths';
import type { LoginPromptReason } from '@/shared/helpers/login-prompt';

export type HomeShortcutId = 'pets' | 'petNew' | 'agenda' | 'explore';

export type HomeShortcut = {
  id: HomeShortcutId;
  label: string;
  description: string;
  to: string;
  // Visitante: o clique simples abre o convite com este motivo (null = link comum, também para o visitante)
  guestReason: LoginPromptReason | null;
};

// Atalhos do Início (MOB-007/033), nesta ordem
export const HOME_SHORTCUTS: readonly HomeShortcut[] = [
  { id: 'pets', label: 'Meus pets', description: 'Veja e edite seus pets', to: paths.pets, guestReason: 'pets' },
  { id: 'petNew', label: 'Cadastrar pet', description: 'Adicione um novo pet', to: paths.petNew, guestReason: 'petForm' },
  { id: 'agenda', label: 'Agenda', description: 'Seus agendamentos', to: paths.agenda, guestReason: 'agenda' },
  { id: 'explore', label: 'Explorar', description: 'Lojas e serviços', to: paths.explore, guestReason: null },
];

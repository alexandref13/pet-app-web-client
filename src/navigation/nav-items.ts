import { paths, type AppPath } from './paths';

export type NavIconName = 'home' | 'search' | 'calendar' | 'paw' | 'user';

export type NavItem = {
  label: string;
  to: AppPath;
  icon: NavIconName;
  // true = só ativo na própria rota (Início); sem isso o item fica ativo também nas sub-rotas
  end?: boolean;
};

// Mesmas 5 abas do app mobile, na mesma ordem: barra de abas < 768, links no cabeçalho ≥ 768
export const navItems: readonly NavItem[] = [
  { label: 'Início', to: paths.home, icon: 'home', end: true },
  { label: 'Explorar', to: paths.explore, icon: 'search' },
  { label: 'Agenda', to: paths.agenda, icon: 'calendar' },
  { label: 'Pets', to: paths.pets, icon: 'paw' },
  { label: 'Conta', to: paths.account, icon: 'user' },
];

import { EmptyState } from '@/shared/components/EmptyState/EmptyState';
import { Page } from '@/shared/components/Page/Page';

import type { NavIconName } from '../nav-items';
import { NAV_ICONS } from '../SiteLayout/nav-icons';

type PlaceholderPageProps = {
  title: string;
  // Ícone da aba, decorativo no estado vazio
  icon: NavIconName;
};

// Provisório: ocupa as abas cujo módulo ainda não foi portado do mobile (ver tasks/). Sai com a task de cada módulo.
export function PlaceholderPage({ title, icon }: PlaceholderPageProps) {
  return (
    <Page title={title}>
      <EmptyState
        icon={NAV_ICONS[icon]}
        title="Em breve"
        description="Esta parte do site ainda está sendo construída."
      />
    </Page>
  );
}

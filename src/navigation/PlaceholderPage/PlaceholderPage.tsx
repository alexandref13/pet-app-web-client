import { EmptyState } from '@/shared/components/EmptyState/EmptyState';
import { Page } from '@/shared/components/Page/Page';

type PlaceholderPageProps = {
  title: string;
};

// Provisório: ocupa as abas cujo módulo ainda não foi portado do mobile (ver tasks/). Sai com a task de cada módulo.
export function PlaceholderPage({ title }: PlaceholderPageProps) {
  return (
    <Page title={title}>
      <EmptyState title="Em breve" description="Esta parte do site ainda está sendo construída." />
    </Page>
  );
}

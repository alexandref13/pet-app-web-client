import { ErrorState } from '@/shared/components/ErrorState/ErrorState';
import { Loading } from '@/shared/components/Loading/Loading';
import { Page } from '@/shared/components/Page/Page';

import { useChangeEmailForm } from '../../../controllers/use-change-email-form';
import { ChangeEmailForm } from '../../components/ChangeEmailForm/ChangeEmailForm';

export const CHANGE_EMAIL_TITLE = 'Alterar e-mail';
export const LOADING_CURRENT_EMAIL_LABEL = 'Carregando sua conta';

// Alterar e-mail, passo 1 (dentro do layout da Conta; "Voltar para Conta" vem do layout < 1024). O formulário só
// aparece com o /me carregado: a regra "diferente do atual" depende dele.
export function ChangeEmailPage() {
  const { isLoading, isLoadError, loadErrorMessage, retry, ...form } = useChangeEmailForm();

  let content;
  if (isLoadError) {
    content = <ErrorState message={loadErrorMessage} onRetry={retry} />;
  } else if (isLoading) {
    content = <Loading label={LOADING_CURRENT_EMAIL_LABEL} />;
  } else {
    content = <ChangeEmailForm {...form} />;
  }

  return <Page title={CHANGE_EMAIL_TITLE}>{content}</Page>;
}

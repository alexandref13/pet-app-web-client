import { useNavigate } from 'react-router';

import { paths } from '@/navigation/paths';
import { Page } from '@/shared/components/Page/Page';

import { useAccount } from '../../../controllers/use-account';
import { useChangePasswordForm } from '../../../controllers/use-change-password-form';
import { CHANGE_PASSWORD_TITLE, PASSWORD_CHANGED_NOTICE, toNoticeState } from '../../../service/account-texts';
import { ChangePasswordForm } from '../../components/ChangePasswordForm/ChangePasswordForm';

// Alterar senha: o formulário não depende do /me (o e-mail só preenche o "username" escondido do gerenciador de
// senhas). A sessão nova já vale quando a página volta para a Conta.
export function ChangePasswordPage() {
  const navigate = useNavigate();
  const account = useAccount();
  const form = useChangePasswordForm({
    onChanged: () => void navigate(paths.account, { replace: true, state: toNoticeState(PASSWORD_CHANGED_NOTICE) }),
  });

  return (
    <Page title={CHANGE_PASSWORD_TITLE}>
      <ChangePasswordForm {...form} email={account.user?.email ?? ''} cancelTo={paths.account} />
    </Page>
  );
}

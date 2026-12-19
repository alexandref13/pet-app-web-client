import { useNavigate } from 'react-router';

import type { User } from '@/data/models/user';
import { paths } from '@/navigation/paths';
import { ErrorState } from '@/shared/components/ErrorState/ErrorState';
import { Loading } from '@/shared/components/Loading/Loading';
import { Page } from '@/shared/components/Page/Page';

import { useAccount } from '../../../controllers/use-account';
import { useEditProfileForm } from '../../../controllers/use-edit-profile-form';
import {
  EDIT_PROFILE_TITLE,
  LOADING_ACCOUNT_LABEL,
  PROFILE_UPDATED_NOTICE,
  toNoticeState,
} from '../../../service/account-texts';
import { EditProfileForm } from '../../components/EditProfileForm/EditProfileForm';

type EditProfileFormSectionProps = { user: User };

// Componente à parte: o formulário só monta com o /me carregado e é pré-preenchido uma vez
function EditProfileFormSection({ user }: EditProfileFormSectionProps) {
  const navigate = useNavigate();
  const form = useEditProfileForm({
    user,
    onSaved: () => void navigate(paths.account, { replace: true, state: toNoticeState(PROFILE_UPDATED_NOTICE) }),
  });
  return <EditProfileForm {...form} cancelTo={paths.account} />;
}

export function EditProfilePage() {
  const account = useAccount();
  const user = account.user;

  let content;
  if (account.isError) {
    content = <ErrorState message={account.errorMessage} onRetry={account.retry} />;
  } else if (!user) {
    content = <Loading label={LOADING_ACCOUNT_LABEL} />;
  } else {
    content = <EditProfileFormSection key={user.id} user={user} />;
  }

  return <Page title={EDIT_PROFILE_TITLE}>{content}</Page>;
}

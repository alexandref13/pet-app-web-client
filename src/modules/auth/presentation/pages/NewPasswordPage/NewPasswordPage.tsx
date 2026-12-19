import { Navigate } from 'react-router';

import { paths } from '@/navigation/paths';
import { FormAlert } from '@/shared/components/FormAlert/FormAlert';

import type { PasswordResetLocationState } from '../../../controllers/use-forgot-password-form';
import { RESET_RESTART_NOTICE, useNewPasswordForm } from '../../../controllers/use-new-password-form';
import { AuthCard } from '../../components/AuthCard/AuthCard';
import { NewPasswordForm } from '../../components/NewPasswordForm/NewPasswordForm';

export const NEW_PASSWORD_TITLE = 'Nova senha';

const RESTART_STATE: PasswordResetLocationState = { notice: RESET_RESTART_NOTICE };

// Etapa 3 de 3: senha nova. Sem a concessão em memória (recarregou ou abriu a URL direto) recomeça pela etapa 1.
export function NewPasswordPage() {
  const { hasGrant, formError, submit, ...form } = useNewPasswordForm();

  if (!hasGrant) return <Navigate to={paths.forgotPassword} replace state={RESTART_STATE} />;

  return (
    <AuthCard title={NEW_PASSWORD_TITLE}>
      {formError ? <FormAlert tone="error" message={formError} /> : null}
      <NewPasswordForm {...form} onSubmit={submit} />
    </AuthCard>
  );
}

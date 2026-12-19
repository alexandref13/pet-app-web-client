import { paths } from '@/navigation/paths';
import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { FormAlert } from '@/shared/components/FormAlert/FormAlert';

import { useForgotPasswordForm } from '../../../controllers/use-forgot-password-form';
import { AuthCard } from '../../components/AuthCard/AuthCard';
import { ForgotPasswordForm } from '../../components/ForgotPasswordForm/ForgotPasswordForm';

export const FORGOT_PASSWORD_TITLE = 'Recuperar senha';

// Etapa 1 de 3: e-mail da conta
export function ForgotPasswordPage() {
  const { notice, formError, submit, ...form } = useForgotPasswordForm();

  return (
    <AuthCard
      title={FORGOT_PASSWORD_TITLE}
      subtitle="Informe o e-mail da sua conta. Se ele estiver cadastrado, enviaremos um código."
      footerLabel="Lembrou a senha?"
      footer={<ButtonLink to={paths.login} label="Entrar" variant="secondary" />}
    >
      {notice ? <FormAlert tone="info" message={notice} /> : null}
      {formError ? <FormAlert tone="error" message={formError} /> : null}
      <ForgotPasswordForm {...form} onSubmit={submit} />
    </AuthCard>
  );
}

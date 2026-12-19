import { paths } from '@/navigation/paths';
import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { FormAlert } from '@/shared/components/FormAlert/FormAlert';

import { useLoginForm } from '../../../controllers/use-login-form';
import { AuthCard } from '../../components/AuthCard/AuthCard';
import { LoginForm } from '../../components/LoginForm/LoginForm';

export function LoginPage() {
  const { notice, formError, submit, returnState, ...form } = useLoginForm();

  return (
    <AuthCard
      title="Entrar"
      subtitle="Agende banho, tosa e consultas para o seu pet."
      footerLabel="Ainda não tem conta?"
      footer={<ButtonLink to={paths.register} state={returnState} label="Criar conta" variant="secondary" />}
      homeTo={paths.home}
    >
      {notice ? <FormAlert tone="info" message={notice} /> : null}
      {formError ? <FormAlert tone="error" message={formError} /> : null}
      <LoginForm {...form} onSubmit={submit} forgotPasswordTo={paths.forgotPassword} />
    </AuthCard>
  );
}

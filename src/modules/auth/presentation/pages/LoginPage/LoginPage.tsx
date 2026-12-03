import { Link } from 'react-router';

import { paths } from '@/navigation/paths';
import { FormAlert } from '@/shared/components/FormAlert/FormAlert';

import { useLoginForm } from '../../../controllers/use-login-form';
import { AuthCard } from '../../components/AuthCard/AuthCard';
import { LoginForm } from '../../components/LoginForm/LoginForm';

export function LoginPage() {
  const { notice, formError, submit, ...form } = useLoginForm();

  return (
    <AuthCard
      title="Entrar"
      subtitle="Agende banho, tosa e consultas para o seu pet."
      footer={
        <p>
          Ainda não tem conta? <Link to={paths.register}>Criar conta</Link>
        </p>
      }
    >
      {notice ? <FormAlert tone="info" message={notice} /> : null}
      {formError ? <FormAlert tone="error" message={formError} /> : null}
      <LoginForm {...form} onSubmit={submit} />
    </AuthCard>
  );
}

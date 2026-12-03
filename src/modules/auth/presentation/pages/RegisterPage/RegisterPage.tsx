import { Link } from 'react-router';

import { paths } from '@/navigation/paths';
import { FormAlert } from '@/shared/components/FormAlert/FormAlert';

import { useRegisterForm } from '../../../controllers/use-register-form';
import { AuthCard } from '../../components/AuthCard/AuthCard';
import { RegisterForm } from '../../components/RegisterForm/RegisterForm';

export function RegisterPage() {
  const { formError, submit, ...form } = useRegisterForm();

  return (
    <AuthCard
      title="Criar conta"
      subtitle="Depois de criar, enviaremos um código para confirmar seu e-mail."
      footer={
        <p>
          Já tem conta? <Link to={paths.login}>Entrar</Link>
        </p>
      }
    >
      {formError ? <FormAlert tone="error" message={formError} /> : null}
      <RegisterForm {...form} onSubmit={submit} />
    </AuthCard>
  );
}

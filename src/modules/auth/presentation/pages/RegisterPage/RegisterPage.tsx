import { paths } from '@/navigation/paths';
import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { FormAlert } from '@/shared/components/FormAlert/FormAlert';

import { useRegisterForm } from '../../../controllers/use-register-form';
import { AuthCard } from '../../components/AuthCard/AuthCard';
import { RegisterForm } from '../../components/RegisterForm/RegisterForm';

export function RegisterPage() {
  const { formError, submit, returnState, ...form } = useRegisterForm();

  return (
    <AuthCard
      title="Criar conta"
      subtitle="Depois de criar, enviaremos um código para confirmar seu e-mail."
      footerLabel="Já tem conta?"
      footer={<ButtonLink to={paths.login} state={returnState} label="Entrar" variant="secondary" />}
      homeTo={paths.home}
    >
      {formError ? <FormAlert tone="error" message={formError} /> : null}
      <RegisterForm {...form} onSubmit={submit} />
    </AuthCard>
  );
}

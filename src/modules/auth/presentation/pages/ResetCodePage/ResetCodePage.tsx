import { Navigate } from 'react-router';

import { paths } from '@/navigation/paths';
import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { FormAlert } from '@/shared/components/FormAlert/FormAlert';

import { useResetCodeForm } from '../../../controllers/use-reset-code-form';
import { AuthCard } from '../../components/AuthCard/AuthCard';
import { CodeForm } from '../../components/CodeForm/CodeForm';

import styles from './ResetCodePage.module.css';

export const RESET_CODE_TITLE = 'Digite o código';

// Etapa 2 de 3: código do e-mail (mesma composição de Confirmar e-mail, no cartão de Entrar)
export function ResetCodePage() {
  const { email, hasEmail, notice, formError, submit, resend, ...form } = useResetCodeForm();

  // URL direta, sem o e-mail da etapa anterior
  if (!hasEmail) return <Navigate to={paths.forgotPassword} replace />;

  return (
    <AuthCard title={RESET_CODE_TITLE}>
      <p className={styles.lead}>
        Código enviado para <strong>{email}</strong>.
      </p>
      {notice ? <FormAlert tone="info" message={notice} /> : null}
      {formError ? <FormAlert tone="error" message={formError} /> : null}
      <CodeForm {...form} onSubmit={submit} onResend={resend} submitLabel="Verificar código" />
      <ButtonLink to={paths.login} label="Voltar para entrar" variant="quiet" />
    </AuthCard>
  );
}

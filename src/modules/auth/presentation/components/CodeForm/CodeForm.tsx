import type { FormEvent, Ref } from 'react';
import type { FieldErrors } from 'react-hook-form';

import { Button } from '@/shared/components/Button/Button';
import { OtpField, type OtpFieldHandle } from '@/shared/components/OtpField/OtpField';

import { CODE_ATTEMPTS_HINT, type CodeFormValues } from '../../../controllers/use-code-form';
import { formatCountdown } from '../../../service/countdown';

import styles from './CodeForm.module.css';

export const CODE_FIELD_LABEL = 'Código de verificação';

type CodeFormProps = {
  codeField: {
    name: string;
    value: string;
    onChange: (value: string) => void;
    onBlur: () => void;
    ref: Ref<OtpFieldHandle>;
  };
  errors: FieldErrors<CodeFormValues>;
  // Sem evento = envio automático ao completar as 6 caixas (a trava contra envio duplo fica no controller)
  onSubmit: (event?: FormEvent<HTMLFormElement>) => void;
  isSubmitting: boolean;
  submitLabel: string;
  onResend: () => void;
  isResending: boolean;
  isCoolingDown: boolean;
  secondsLeft: number;
  // Texto da região role="status" (ex.: "Você já pode reenviar o código.")
  resendAnnouncement: string;
};

// Código de 6 dígitos + reenviar com espera (base de confirmar e-mail; depois, redefinir senha)
export function CodeForm({
  codeField,
  errors,
  onSubmit,
  isSubmitting,
  submitLabel,
  onResend,
  isResending,
  isCoolingDown,
  secondsLeft,
  resendAnnouncement,
}: CodeFormProps) {
  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate aria-labelledby="page-title">
      <OtpField
        {...codeField}
        label={CODE_FIELD_LABEL}
        autoFocus
        hint={CODE_ATTEMPTS_HINT}
        error={errors.code?.message}
        onComplete={() => onSubmit()}
      />
      <Button type="submit" label={submitLabel} isLoading={isSubmitting} />
      <div className={styles.resend}>
        <Button
          label={isCoolingDown ? `Reenviar código em ${formatCountdown(secondsLeft)}` : 'Reenviar código'}
          variant="quiet"
          disabled={isCoolingDown}
          isLoading={isResending}
          onClick={onResend}
        />
        <p role="status" className="visually-hidden">
          {resendAnnouncement}
        </p>
      </div>
    </form>
  );
}

import type { FormEventHandler } from 'react';
import type { FieldErrors, UseFormRegisterReturn } from 'react-hook-form';

import { Button } from '@/shared/components/Button/Button';
import { TextField } from '@/shared/components/TextField/TextField';

import { CODE_ATTEMPTS_HINT, type CodeFormValues } from '../../../controllers/use-code-form';
import { formatCountdown } from '../../../service/countdown';

import styles from './CodeForm.module.css';

type CodeFormProps = {
  fields: { code: UseFormRegisterReturn };
  errors: FieldErrors<CodeFormValues>;
  onSubmit: FormEventHandler<HTMLFormElement>;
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
  fields,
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
      <TextField
        {...fields.code}
        label="Código"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={12}
        autoFocus
        hint={CODE_ATTEMPTS_HINT}
        error={errors.code?.message}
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

import { Button } from '@/shared/components/Button/Button';
import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { FormAlert } from '@/shared/components/FormAlert/FormAlert';
import { PhoneField } from '@/shared/components/PhoneField/PhoneField';
import { PhotoField } from '@/shared/components/PhotoField/PhotoField';
import { TextField } from '@/shared/components/TextField/TextField';

import type { EditProfileFormController } from '../../../controllers/use-edit-profile-form';
import { PHONE_HINT, PROFILE_PHOTO_ALT, PROFILE_PHOTO_LABEL } from '../../../service/account-texts';

import styles from '../form.module.css';

type EditProfileFormProps = EditProfileFormController & {
  // Para onde "Cancelar" leva (Conta)
  cancelTo: string;
};

// Uma coluna em todas as larguras (até 640 px a partir de 768). Campos desabilitados enquanto salva; as ações ficam
// no fluxo da página (a barra de abas sticky do celular não cobre o Salvar).
export function EditProfileForm({
  fields,
  errors,
  submit,
  isSubmitting,
  formError,
  maxBirthDate,
  currentImageUrl,
  draft,
  photoStatus,
  photoError,
  selectPhoto,
  removePhoto,
  photoButtonRef,
  cancelTo,
}: EditProfileFormProps) {
  return (
    <form className={styles.form} onSubmit={submit} noValidate aria-labelledby="page-title">
      {formError ? <FormAlert message={formError} tone="error" /> : null}
      <PhotoField
        label={PROFILE_PHOTO_LABEL}
        previewAlt={PROFILE_PHOTO_ALT}
        currentImageUrl={currentImageUrl}
        draft={draft}
        status={photoStatus}
        error={photoError ?? undefined}
        disabled={isSubmitting}
        onSelectFile={selectPhoto}
        onRemove={removePhoto}
        buttonRef={photoButtonRef}
      />
      <TextField
        {...fields.name}
        label="Nome"
        type="text"
        autoComplete="name"
        aria-required="true"
        disabled={isSubmitting}
        error={errors.name?.message}
      />
      <PhoneField
        {...fields.phone}
        label="Celular"
        hint={PHONE_HINT}
        aria-required="true"
        disabled={isSubmitting}
        error={errors.phone?.message}
      />
      <TextField
        {...fields.birthDate}
        label="Data de nascimento (opcional)"
        type="date"
        max={maxBirthDate}
        disabled={isSubmitting}
        error={errors.birthDate?.message}
      />
      <div className={styles.actions}>
        <Button type="submit" label="Salvar" isLoading={isSubmitting} />
        <ButtonLink to={cancelTo} label="Cancelar" variant="secondary" />
      </div>
    </form>
  );
}

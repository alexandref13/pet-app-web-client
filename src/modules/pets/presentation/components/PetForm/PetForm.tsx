import { Button } from '@/shared/components/Button/Button';
import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { FormAlert } from '@/shared/components/FormAlert/FormAlert';
import { PhotoField } from '@/shared/components/PhotoField/PhotoField';
import { SegmentedField } from '@/shared/components/SegmentedField/SegmentedField';
import { TextAreaField } from '@/shared/components/TextAreaField/TextAreaField';
import { TextField } from '@/shared/components/TextField/TextField';

import type { PetFormController } from '../../../controllers/use-pet-form';
import { PET_SEX_OPTIONS, PET_SIZE_OPTIONS, TRI_STATE_OPTIONS } from '../../../service/pet-labels';

import styles from './PetForm.module.css';

type PetFormProps = PetFormController & {
  // Para onde "Cancelar" leva (lista no cadastro, ficha na edição)
  cancelTo: string;
  // Estado de navegação do "Cancelar" (ex.: volta ao checklist de pendências com o resume, WC-006)
  cancelState?: unknown;
};

// Uma coluna no celular; Nome e Raça lado a lado a partir de 1024. As ações ficam no fluxo da página (nunca fixas):
// a barra de abas sticky do celular não cobre o Salvar.
export function PetForm({
  fields,
  segmented,
  errors,
  specialCareHint,
  isSpecialCareOverLimit,
  submit,
  isSubmitting,
  formError,
  currentImageUrl,
  draft,
  photoStatus,
  photoError,
  photoAlt,
  selectPhoto,
  removePhoto,
  photoButtonRef,
  cancelTo,
  cancelState,
}: PetFormProps) {
  return (
    <form className={styles.form} onSubmit={submit} noValidate aria-labelledby="page-title">
      {formError ? <FormAlert message={formError} tone="error" /> : null}
      <PhotoField
        label="Foto do pet"
        previewAlt={photoAlt}
        currentImageUrl={currentImageUrl}
        draft={draft}
        status={photoStatus}
        error={photoError ?? undefined}
        disabled={isSubmitting}
        onSelectFile={selectPhoto}
        onRemove={removePhoto}
        buttonRef={photoButtonRef}
      />
      <div className={styles.row}>
        <TextField
          {...fields.name}
          label="Nome"
          type="text"
          autoComplete="off"
          aria-required="true"
          error={errors.name?.message}
        />
        <TextField
          {...fields.breed}
          label="Raça"
          type="text"
          autoComplete="off"
          aria-required="true"
          error={errors.breed?.message}
        />
      </div>
      <SegmentedField {...segmented.size} label="Porte" options={PET_SIZE_OPTIONS} required />
      <SegmentedField {...segmented.sex} label="Sexo" options={PET_SEX_OPTIONS} required />
      <SegmentedField {...segmented.isVaccinated} label="Vacinado" options={TRI_STATE_OPTIONS} />
      <SegmentedField {...segmented.isNeutered} label="Castrado" options={TRI_STATE_OPTIONS} />
      <TextAreaField
        {...fields.specialCare}
        label="Alergias ou cuidados especiais (opcional)"
        hint={specialCareHint}
        isHintError={isSpecialCareOverLimit}
        error={errors.specialCare?.message}
      />
      <div className={styles.actions}>
        <Button type="submit" label="Salvar" isLoading={isSubmitting} />
        <ButtonLink to={cancelTo} state={cancelState} label="Cancelar" variant="secondary" />
      </div>
    </form>
  );
}

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { useController, useForm, useWatch, type Control, type FieldPath } from 'react-hook-form';

import type { PhotoChange } from '@/data/models/image';
import { applyApiFieldErrors } from '@/shared/helpers/apply-api-field-errors';
import { getErrorMessageWithRetry } from '@/shared/helpers/get-error-message';
import { hasApiErrorCode, PET_NOT_FOUND } from '@/shared/helpers/has-api-error-code';
import {
  getRejectedImageMessage,
  IMAGE_MODERATION_UNAVAILABLE_MESSAGE,
  isImageCheckUnavailableError,
  isRejectedImageError,
} from '@/shared/helpers/is-rejected-image-error';
import { validateImageFile } from '@/shared/validation/image-file';

import type { Pet } from '../data/models/pet';
import { useCreatePetMutation } from '../data/queries/use-create-pet-mutation';
import { useUpdatePetMutation } from '../data/queries/use-update-pet-mutation';
import {
  EMPTY_PET_FORM_VALUES,
  PET_FORM_FIELDS,
  toPetFormValues,
  toPetInput,
  type PetFormValues,
} from '../service/pet-form-mapper';
import {
  PET_SPECIAL_CARE_MAX,
  validatePetBreed,
  validatePetName,
  validatePetSex,
  validatePetSize,
  validatePetSpecialCare,
} from '../service/pet-validation';

export const NEW_PHOTO_STATUS = 'Foto escolhida. Ela será enviada ao salvar.';
export const REMOVE_PHOTO_STATUS = 'A foto será removida ao salvar.';
const DEFAULT_PHOTO_ALT = 'Foto do pet';

type SegmentedName = 'size' | 'sex' | 'isVaccinated' | 'isNeutered';

type UsePetFormParams = {
  // Ausente = cadastro
  pet?: Pet;
  onSaved: (pet: Pet) => void;
  // Edição: o pet sumiu (PET_NOT_FOUND ao salvar)
  onNotFound: () => void;
};

function photoStatusOf(draft: PhotoChange): string | null {
  if (draft.type === 'replace') return NEW_PHOTO_STATUS;
  if (draft.type === 'remove') return REMOVE_PHOTO_STATUS;
  return null;
}

// Rádio em pílulas ligado ao RHF: o ref do useController guarda o focus do SegmentedField (setFocus e foco do erro)
function useSegmentedField<N extends SegmentedName>(
  control: Control<PetFormValues>,
  name: N,
  validate?: (value: string) => true | string,
) {
  const { field, fieldState } = useController({ control, name, rules: validate ? { validate } : undefined });
  return {
    name: field.name,
    value: field.value,
    onChange: field.onChange,
    onBlur: field.onBlur,
    ref: field.ref,
    error: fieldState.error?.message,
  };
}

export function usePetForm({ pet, onSaved, onNotFound }: UsePetFormParams) {
  const { register, control, handleSubmit, setError, setFocus, getFieldState, reset, formState } =
    useForm<PetFormValues>({ defaultValues: pet ? toPetFormValues(pet) : EMPTY_PET_FORM_VALUES });
  const create = useCreatePetMutation();
  const update = useUpdatePetMutation();
  const [draft, setDraft] = useState<PhotoChange>({ type: 'keep' });
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const photoButtonRef = useRef<HTMLButtonElement>(null);
  // RHF isSubmitting não bloqueia dois cliques no mesmo lote: o ref sim
  const isSubmittingRef = useRef(false);
  const [isSaving, setIsSaving] = useState(false);

  // Pré-preenche uma vez por pet: um refetch em segundo plano (mesmo id, dados novos) nunca apaga o que foi digitado
  const prefilledIdRef = useRef<string | null>(pet?.id ?? null);
  useEffect(() => {
    if (!pet || prefilledIdRef.current === pet.id) return;
    prefilledIdRef.current = pet.id;
    reset(toPetFormValues(pet));
    setDraft({ type: 'keep' });
    setPhotoError(null);
    setFormError(null);
  }, [pet, reset]);

  // Ordem de registro = ordem do formulário (o RHF foca o primeiro inválido nessa ordem)
  const name = register('name', { validate: validatePetName });
  const breed = register('breed', { validate: validatePetBreed });
  const size = useSegmentedField(control, 'size', validatePetSize);
  const sex = useSegmentedField(control, 'sex', validatePetSex);
  const isVaccinated = useSegmentedField(control, 'isVaccinated');
  const isNeutered = useSegmentedField(control, 'isNeutered');
  const specialCare = register('specialCare', { validate: validatePetSpecialCare });

  const watchedName = useWatch({ control, name: 'name' });
  const specialCareValue = useWatch({ control, name: 'specialCare' });
  const hasSavedPhoto = pet?.photoUrl != null;
  const trimmedName = watchedName.trim();

  const selectPhoto = (file: File): void => {
    const result = validateImageFile(file);
    if (result !== true) {
      // O rascunho anterior (e o preview) continuam
      setPhotoError(result);
      return;
    }
    setPhotoError(null);
    setDraft({ type: 'replace', file });
  };

  const removePhoto = (): void => {
    setDraft(hasSavedPhoto ? { type: 'remove' } : { type: 'keep' });
    setPhotoError(null);
  };

  const focusFirstInvalid = (): void => {
    const first = PET_FORM_FIELDS.find((field) => getFieldState(field).error !== undefined);
    if (first) setFocus(first as FieldPath<PetFormValues>);
  };

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setIsSaving(true);
    // Qualquer novo envio começa sem o alerta do envio anterior (mesmo que a validação do cliente falhe)
    setFormError(null);
    const form: HTMLFormElement | null = event.currentTarget ?? null;
    // Depois de salvar (ou de o pet sumir) a página sai: a guarda continua presa até lá (a navegação do React Router
    // roda em transição; soltar aqui deixaria um segundo envio passar)
    let isLeaving = false;
    // O botão da foto fica desabilitado enquanto salva: o foco só pode ir para ele depois de reabilitar
    let shouldFocusPhotoButton = false;
    const handleValidSubmit = handleSubmit(async (values) => {
      setPhotoError(null);
      const input = toPetInput(values);
      try {
        const saved = pet
          ? await update.mutateAsync({ id: pet.id, input, photo: draft })
          : await create.mutateAsync({ input, photo: draft });
        isLeaving = true;
        onSaved(saved);
      } catch (error) {
        if (pet && hasApiErrorCode(error, PET_NOT_FOUND)) {
          // Excluído em outra aba: a foto enviada já foi apagada (saveWithPhoto); volta para a lista
          isLeaving = true;
          onNotFound();
        } else if (isImageCheckUnavailableError(error)) {
          // Verificação fora do ar: mantém o arquivo escolhido para salvar de novo
          setPhotoError(IMAGE_MODERATION_UNAVAILABLE_MESSAGE);
          shouldFocusPhotoButton = true;
        } else if (isRejectedImageError(error)) {
          // Imagem recusada: volta à foto salva (ou sem foto) para escolher outra ou salvar sem foto
          setDraft({ type: 'keep' });
          setPhotoError(getRejectedImageMessage(error));
          shouldFocusPhotoButton = true;
        } else if (applyApiFieldErrors(error, setError, PET_FORM_FIELDS)) {
          focusFirstInvalid();
        } else {
          // Inclui SERVICE_UNAVAILABLE, IMAGE_NOT_FOUND e IMAGE_ALREADY_IN_USE: o rascunho da foto continua
          setFormError(getErrorMessageWithRetry(error));
        }
      }
    });
    void handleValidSubmit().finally(() => {
      if (isLeaving) return;
      isSubmittingRef.current = false;
      flushSync(() => setIsSaving(false));
      if (shouldFocusPhotoButton) {
        photoButtonRef.current?.focus();
      } else if (!document.activeElement || document.activeElement === document.body) {
        // O botão Salvar desabilitado perdeu o foco: devolve para ele em vez de deixar no <body>
        form?.querySelector<HTMLElement>('button[type="submit"]')?.focus();
      }
    });
  };

  return {
    fields: { name, breed, specialCare },
    segmented: { size, sex, isVaccinated, isNeutered },
    errors: formState.errors,
    specialCareHint: `${specialCareValue.length}/${PET_SPECIAL_CARE_MAX}`,
    isSpecialCareOverLimit: specialCareValue.length > PET_SPECIAL_CARE_MAX,
    submit,
    isSubmitting: isSaving,
    formError,
    currentImageUrl: pet?.photoUrl ?? null,
    draft,
    photoStatus: photoStatusOf(draft),
    photoError,
    photoAlt: trimmedName ? `Foto de ${trimmedName}` : DEFAULT_PHOTO_ALT,
    selectPhoto,
    removePhoto,
    photoButtonRef,
  };
}

export type PetFormController = ReturnType<typeof usePetForm>;

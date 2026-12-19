import { useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { useForm } from 'react-hook-form';

import type { PhotoChange } from '@/data/models/image';
import type { User } from '@/data/models/user';
import { applyApiFieldErrors } from '@/shared/helpers/apply-api-field-errors';
import { getApiErrorDetails } from '@/shared/helpers/get-api-error-details';
import { getErrorMessage, getErrorMessageWithRetry } from '@/shared/helpers/get-error-message';
import { hasApiErrorCode, IMAGE_ALREADY_IN_USE, IMAGE_NOT_FOUND } from '@/shared/helpers/has-api-error-code';
import {
  getRejectedImageMessage,
  IMAGE_MODERATION_UNAVAILABLE_MESSAGE,
  isImageCheckUnavailableError,
  isPhotoUploadLimitError,
  isRejectedImageError,
} from '@/shared/helpers/is-rejected-image-error';
import { photoDraftStatus } from '@/shared/helpers/photo-draft-status';
import { localIsoToday } from '@/shared/utils/iso-date';
import { validateImageFile } from '@/shared/validation/image-file';
import { validateBirthDate, validateName } from '@/shared/validation/person-validation';
import { validateRequiredPhone } from '@/shared/validation/phone';

import { useUpdateProfileMutation } from '../data/queries/use-update-profile-mutation';
import {
  PROFILE_FORM_FIELDS,
  toProfileFormValues,
  toProfileInput,
  type ProfileFormValues,
} from '../service/profile-form-mapper';


// Campo do 422 do PUT /me que aponta para a foto (vai para o campo da foto, não para o formulário)
const PHOTO_IMAGE_ID_FIELD = 'photo_image_id';

type UseEditProfileFormParams = {
  // /me já carregado: o formulário só monta depois dele (pré-preenchido uma vez)
  user: User;
  onSaved: () => void;
  // "Hoje" (AAAA-MM-DD, horário local) para validar a data de nascimento; parâmetro só para os testes
  today?: () => string;
};

// Para onde o foco vai quando o envio termina sem sair da página (os campos ficam desabilitados enquanto salva:
// o foco só pode ir depois de reabilitar)
type FocusTarget = 'field' | 'photo' | 'submit';

// Mensagem da foto vinda do salvamento (erro do upload ou do PUT /me que aponta para a imagem); null = não é da foto
function photoErrorOf(error: unknown): string | null {
  if (isImageCheckUnavailableError(error)) return IMAGE_MODERATION_UNAVAILABLE_MESSAGE;
  if (isRejectedImageError(error)) return getRejectedImageMessage(error);
  // 429/507 do POST /images: mensagem do servidor (com a espera do Retry-After)
  if (isPhotoUploadLimitError(error)) return getErrorMessageWithRetry(error);
  if (hasApiErrorCode(error, IMAGE_NOT_FOUND) || hasApiErrorCode(error, IMAGE_ALREADY_IN_USE)) {
    return getErrorMessage(error);
  }
  return null;
}

// Editar perfil (PUT /me, sempre com phone): nome, celular, nascimento e foto. Foto mantida = chave omitida.
export function useEditProfileForm({ user, onSaved, today = localIsoToday }: UseEditProfileFormParams) {
  const { register, handleSubmit, setError, setFocus, getFieldState, formState } = useForm<ProfileFormValues>({
    defaultValues: toProfileFormValues(user),
    // Os campos ficam desabilitados enquanto salva: o foco do erro vai no finally, depois de reabilitar
    shouldFocusError: false,
  });
  const update = useUpdateProfileMutation();
  const [draft, setDraft] = useState<PhotoChange>({ type: 'keep' });
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const photoButtonRef = useRef<HTMLButtonElement>(null);
  // RHF isSubmitting não bloqueia dois cliques no mesmo lote: o ref sim
  const isSubmittingRef = useRef(false);
  const [isSaving, setIsSaving] = useState(false);

  const fields = {
    name: register('name', { validate: validateName }),
    phone: register('phone', { validate: validateRequiredPhone }),
    birthDate: register('birthDate', { validate: (value) => validateBirthDate(value, today()) }),
  };

  const hasSavedPhoto = user.photoUrl !== null;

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

  const focusFirstInvalid = (): boolean => {
    const first = PROFILE_FORM_FIELDS.find((field) => getFieldState(field).error !== undefined);
    if (!first) return false;
    setFocus(first);
    return true;
  };

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setIsSaving(true);
    // Qualquer novo envio começa sem o alerta do envio anterior (mesmo que a validação do cliente falhe)
    setFormError(null);
    const form: HTMLFormElement | null = event.currentTarget ?? null;
    // Depois de salvar a página sai: a guarda continua presa até lá (a navegação roda em transição)
    let isLeaving = false;
    let focusTarget: FocusTarget = 'submit';
    const handleValidSubmit = handleSubmit(
      async (values) => {
        setPhotoError(null);
        try {
          await update.mutateAsync({ input: toProfileInput(values), photo: draft });
          isLeaving = true;
          onSaved();
        } catch (error) {
          const photoMessage = photoErrorOf(error);
          if (photoMessage !== null) {
            // Recusada: volta à foto salva (ou sem foto) para escolher outra ou salvar sem ela. Verificação fora do
            // ar, limite do envio e imagem não aceita pelo perfil mantêm o arquivo escolhido.
            if (isRejectedImageError(error)) setDraft({ type: 'keep' });
            setPhotoError(photoMessage);
            focusTarget = 'photo';
            return;
          }
          const photoDetail = getApiErrorDetails(error).find((detail) => detail.field === PHOTO_IMAGE_ID_FIELD);
          if (photoDetail) setPhotoError(photoDetail.message);
          if (applyApiFieldErrors(error, setError, PROFILE_FORM_FIELDS)) {
            focusTarget = 'field';
          } else if (photoDetail) {
            focusTarget = 'photo';
          } else {
            // 503/429/rede e demais: o rascunho da foto continua
            setFormError(getErrorMessageWithRetry(error));
          }
        }
      },
      () => {
        focusTarget = 'field';
      },
    );
    void handleValidSubmit().finally(() => {
      if (isLeaving) return;
      isSubmittingRef.current = false;
      flushSync(() => setIsSaving(false));
      if (focusTarget === 'field' && focusFirstInvalid()) return;
      if (focusTarget === 'photo') {
        photoButtonRef.current?.focus();
      } else if (!document.activeElement || document.activeElement === document.body) {
        // O botão Salvar desabilitado perdeu o foco: devolve para ele em vez de deixar no <body>
        form?.querySelector<HTMLElement>('button[type="submit"]')?.focus();
      }
    });
  };

  return {
    fields,
    errors: formState.errors,
    submit,
    isSubmitting: isSaving,
    formError,
    maxBirthDate: today(),
    currentImageUrl: user.photoUrl,
    draft,
    photoStatus: photoDraftStatus(draft),
    photoError,
    selectPhoto,
    removePhoto,
    photoButtonRef,
  };
}

export type EditProfileFormController = ReturnType<typeof useEditProfileForm>;

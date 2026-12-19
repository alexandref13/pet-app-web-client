import { useId, useImperativeHandle, useRef, type Ref } from 'react';
import { Link } from 'react-router';

import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import type { ChoiceGroupHandle } from '@/shared/components/ChoiceChip/ChoiceChip';
import { EmptyState } from '@/shared/components/EmptyState/EmptyState';
import { ErrorState } from '@/shared/components/ErrorState/ErrorState';
import { AlertCircleIcon, PawIcon, PlusIcon } from '@/shared/components/Icon/icons';
import { Loading } from '@/shared/components/Loading/Loading';

import {
  ADD_PET_LABEL,
  NO_COMPATIBLE_PET_ACTION,
  NO_COMPATIBLE_PET_TITLE,
  NO_PROFESSIONAL_DESCRIPTION,
  NO_PROFESSIONAL_TITLE,
  PET_GROUP_LABEL,
  PETS_LOADING_LABEL,
  PROFESSIONAL_GROUP_LABEL,
  SUMMARY_PROFESSIONAL_LABEL,
} from '../../../service/booking-copy';
import type { PetOptionView } from '../../../service/booking-formatters';
import type { ProfessionalOptionView } from '../../../service/booking-professional';
import styles from '../pick-card.module.css';
import { PetOption } from '../PetOption/PetOption';
import { ProfessionalOption } from '../ProfessionalOption/ProfessionalOption';

import stepStyles from './PetStep.module.css';

export type ProfessionalSection =
  | { kind: 'hidden' }
  | { kind: 'auto'; name: string }
  | { kind: 'empty' }
  | { kind: 'choose'; options: readonly ProfessionalOptionView[]; value: string };

type PetStepProps = {
  isLoading: boolean;
  isError: boolean;
  errorMessage: string;
  onRetry: () => void;
  petOptions: readonly PetOptionView[];
  hasCompatiblePet: boolean;
  sizesHint: string | null;
  selectedPetId: string | null;
  petError?: string;
  onSelectPet: (petId: string) => void;
  professional: ProfessionalSection;
  professionalError?: string;
  onSelectProfessional: (value: string) => void;
  // "Cadastrar outro pet" (o estado leva a volta para este passo)
  addPetTo: string;
  addPetState: unknown;
  petGroupRef: Ref<ChoiceGroupHandle>;
  professionalGroupRef: Ref<ChoiceGroupHandle>;
};

// Passo 1 (design v1 frame 05): grupo de rádios "Pet" em cartões e, conforme a loja, o grupo "Profissional"
export function PetStep({
  isLoading,
  isError,
  errorMessage,
  onRetry,
  petOptions,
  hasCompatiblePet,
  sizesHint,
  selectedPetId,
  petError,
  onSelectPet,
  professional,
  professionalError,
  onSelectProfessional,
  addPetTo,
  addPetState,
  petGroupRef,
  professionalGroupRef,
}: PetStepProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const petErrorId = `${id}-pet-error`;
  const professionalErrorId = `${id}-professional-error`;
  const petInputsRef = useRef(new Map<string, HTMLInputElement>());
  const professionalInputsRef = useRef(new Map<string, HTMLInputElement>());
  const noPetTitleRef = useRef<HTMLHeadingElement>(null);
  const noProfessionalTitleRef = useRef<HTMLHeadingElement>(null);

  // Foco do Continuar: o marcado, senão o primeiro habilitado, senão o título do estado vazio
  useImperativeHandle(
    petGroupRef,
    () => ({
      focus: () => {
        const enabled = petOptions.filter((option) => !option.isDisabled);
        const target = enabled.find((option) => option.id === selectedPetId) ?? enabled[0];
        if (target) petInputsRef.current.get(target.id)?.focus();
        else noPetTitleRef.current?.focus();
      },
    }),
    [petOptions, selectedPetId],
  );
  useImperativeHandle(
    professionalGroupRef,
    () => ({
      focus: () => {
        if (professional.kind === 'empty') {
          noProfessionalTitleRef.current?.focus();
          return;
        }
        if (professional.kind !== 'choose') return;
        const target = professional.options.find((option) => option.value === professional.value) ?? professional.options[0];
        if (target) professionalInputsRef.current.get(target.value)?.focus();
      },
    }),
    [professional],
  );

  if (isLoading) return <Loading label={PETS_LOADING_LABEL} />;
  if (isError) return <ErrorState message={errorMessage} onRetry={onRetry} />;

  // Sem pet compatível a dica dos portes já está no estado vazio: o grupo não a repete
  const groupHint = hasCompatiblePet ? sizesHint : null;
  const describedBy = [groupHint ? hintId : null, petError ? petErrorId : null].filter(Boolean).join(' ');

  return (
    <div className={stepStyles.step}>
      {hasCompatiblePet ? null : (
        <EmptyState
          icon={<PawIcon />}
          title={NO_COMPATIBLE_PET_TITLE}
          description={sizesHint ?? undefined}
          titleRef={noPetTitleRef}
          action={<ButtonLink to={addPetTo} state={addPetState} label={NO_COMPATIBLE_PET_ACTION} icon={<PlusIcon />} />}
        />
      )}
      {petOptions.length > 0 ? (
        <fieldset className={stepStyles.group} aria-describedby={describedBy || undefined}>
          <legend className={stepStyles.legend}>{PET_GROUP_LABEL}</legend>
          {groupHint ? (
            <p id={hintId} className={stepStyles.hint}>
              {groupHint}
            </p>
          ) : null}
          <div className={stepStyles.grid}>
            {petOptions.map((option) => (
              <PetOption
                key={option.id}
                name={`${id}-pet`}
                option={option}
                checked={option.id === selectedPetId}
                invalid={Boolean(petError)}
                onChange={onSelectPet}
                inputRef={(element) => {
                  if (element) petInputsRef.current.set(option.id, element);
                  else petInputsRef.current.delete(option.id);
                }}
              />
            ))}
            {hasCompatiblePet ? (
              <Link to={addPetTo} state={addPetState} className={styles.addCard}>
                <span className={styles.tile} aria-hidden="true">
                  <PlusIcon />
                </span>
                {ADD_PET_LABEL}
              </Link>
            ) : null}
          </div>
          {petError ? (
            <p id={petErrorId} className={stepStyles.error}>
              <AlertCircleIcon />
              {petError}
            </p>
          ) : null}
        </fieldset>
      ) : null}
      {professional.kind === 'auto' ? (
        <p className={stepStyles.autoProfessional}>
          {SUMMARY_PROFESSIONAL_LABEL}: <strong>{professional.name}</strong>
        </p>
      ) : null}
      {professional.kind === 'empty' ? (
        <EmptyState
          title={NO_PROFESSIONAL_TITLE}
          description={NO_PROFESSIONAL_DESCRIPTION}
          titleRef={noProfessionalTitleRef}
        />
      ) : null}
      {professional.kind === 'choose' ? (
        <fieldset className={stepStyles.group} aria-describedby={professionalError ? professionalErrorId : undefined}>
          <legend className={stepStyles.legend}>{PROFESSIONAL_GROUP_LABEL}</legend>
          <div className={stepStyles.grid}>
            {professional.options.map((option) => (
              <ProfessionalOption
                key={option.value}
                name={`${id}-professional`}
                option={option}
                checked={option.value === professional.value}
                invalid={Boolean(professionalError)}
                onChange={onSelectProfessional}
                inputRef={(element) => {
                  if (element) professionalInputsRef.current.set(option.value, element);
                  else professionalInputsRef.current.delete(option.value);
                }}
              />
            ))}
          </div>
          {professionalError ? (
            <p id={professionalErrorId} className={stepStyles.error}>
              <AlertCircleIcon />
              {professionalError}
            </p>
          ) : null}
        </fieldset>
      ) : null}
    </div>
  );
}

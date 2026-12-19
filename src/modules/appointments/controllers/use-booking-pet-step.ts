import { useMemo } from 'react';

import { getErrorMessage } from '@/shared/helpers/get-error-message';

import { acceptedSizesHint, petSizeRejection, toPetOptionView, type PetOptionView } from '../service/booking-formatters';
import {
  professionalOptionValue,
  toProfessionalOptions,
  type ProfessionalOptionView,
} from '../service/booking-professional';

import type { BookingFlow } from './use-booking-flow';

// Seção do profissional (MOB-021): hidden = OFF ou falha (none); auto = ON com 1 (escolhido sozinho);
// empty = ON sem ninguém; choose = ON com 2+ ("Sem preferência" primeiro, nada marcado de início)
export type ProfessionalSectionView =
  | { kind: 'hidden' }
  | { kind: 'auto'; name: string }
  | { kind: 'empty' }
  | { kind: 'choose'; options: ProfessionalOptionView[]; value: string };

const NO_PET_OPTIONS: PetOptionView[] = [];

// Passo 1: pets (porte aceito ou desabilitado com o motivo) e o profissional
export function useBookingPetStep(flow: BookingFlow) {
  const { pets, professionalsQuery, professionalStep, service, draft } = flow;
  const acceptedSizes = service?.acceptedSizes;
  const petItems = pets.data?.items;
  const { rejectedPetId } = flow;

  // O pet recusado pelo servidor (422 PET_SIZE_NOT_ACCEPTED) fica desabilitado com o motivo enquanto o aviso aparece,
  // mesmo que o serviço em cache ainda aceite o porte dele
  const petOptions = useMemo(() => {
    if (!petItems || !acceptedSizes) return NO_PET_OPTIONS;
    return petItems.map((pet) => {
      const option = toPetOptionView(pet, acceptedSizes);
      return pet.id === rejectedPetId ? { ...option, isDisabled: true, reason: petSizeRejection(pet.size) } : option;
    });
  }, [petItems, acceptedSizes, rejectedPetId]);
  const professionalOptions = useMemo(() => toProfessionalOptions(professionalsQuery.data), [professionalsQuery.data]);

  let professional: ProfessionalSectionView = { kind: 'hidden' };
  if (professionalStep.kind === 'skip') {
    const choice = professionalStep.professional;
    if (choice.kind === 'chosen') professional = { kind: 'auto', name: choice.name };
  } else if (professionalOptions.length === 0) {
    professional = { kind: 'empty' };
  } else {
    professional = { kind: 'choose', options: professionalOptions, value: professionalOptionValue(draft?.professional ?? null) };
  }

  const hasPets = petItems !== undefined;
  return {
    // Lista do profissional também precisa assentar: o passo não pisca a seção depois
    isLoading: (!hasPets && pets.isPending) || professionalsQuery.isPending,
    isError: !hasPets && pets.isError,
    errorMessage: getErrorMessage(pets.error),
    retry: () => void pets.refetch(),
    petOptions,
    hasCompatiblePet: petOptions.some((option) => !option.isDisabled),
    sizesHint: acceptedSizes ? acceptedSizesHint(acceptedSizes) : null,
    selectedPetId: draft?.petId ?? null,
    petError: flow.errors.pet,
    professional,
    professionalError: flow.errors.professional,
    selectPet: flow.selectPet,
    // Valor do rádio → escolha (o valor de "Sem preferência" não colide com um UUID)
    selectProfessional: (value: string) => {
      const option = professionalOptions.find((item) => item.value === value);
      if (option) flow.selectProfessional(option.choice);
    },
  };
}

export type BookingPetStep = ReturnType<typeof useBookingPetStep>;

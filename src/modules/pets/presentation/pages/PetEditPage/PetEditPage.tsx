import { useNavigate, useParams } from 'react-router';

import { buildPetPath, paths } from '@/navigation/paths';
import { ErrorState } from '@/shared/components/ErrorState/ErrorState';
import { Loading } from '@/shared/components/Loading/Loading';
import { Page } from '@/shared/components/Page/Page';

import { usePetDetail, LOADING_PET_LABEL } from '../../../controllers/use-pet-detail';
import { usePetForm } from '../../../controllers/use-pet-form';
import type { Pet } from '../../../data/models/pet';
import { PET_NOT_FOUND_NOTICE, PET_UPDATED_NOTICE, toNoticeState } from '../../../service/pet-navigation';
import { PetForm } from '../../components/PetForm/PetForm';
import { PetNotFound } from '../../components/PetNotFound/PetNotFound';

type PetEditFormProps = { pet: Pet };

// Componente à parte: o formulário só monta com o pet carregado e é pré-preenchido uma vez por id
function PetEditForm({ pet }: PetEditFormProps) {
  const navigate = useNavigate();
  const form = usePetForm({
    pet,
    onSaved: (saved) =>
      void navigate(buildPetPath(saved.id), { replace: true, state: toNoticeState(PET_UPDATED_NOTICE) }),
    onNotFound: () => void navigate(paths.pets, { replace: true, state: toNoticeState(PET_NOT_FOUND_NOTICE) }),
  });
  return <PetForm {...form} cancelTo={buildPetPath(pet.id)} />;
}

export function PetEditPage() {
  const { petId = '' } = useParams<{ petId: string }>();
  const detail = usePetDetail(petId);

  let content;
  if (detail.isNotFound) {
    content = <PetNotFound backTo={paths.pets} />;
  } else if (detail.isError) {
    content = <ErrorState message={detail.errorMessage ?? undefined} onRetry={detail.retry} />;
  } else if (!detail.pet) {
    content = <Loading label={LOADING_PET_LABEL} />;
  } else {
    content = <PetEditForm pet={detail.pet} />;
  }

  return <Page title="Editar pet">{content}</Page>;
}

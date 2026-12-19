import { useNavigate } from 'react-router';

import { paths } from '@/navigation/paths';
import { Page } from '@/shared/components/Page/Page';

import { usePetForm } from '../../../controllers/use-pet-form';
import { PET_CREATED_NOTICE, toNoticeState } from '../../../service/pet-navigation';
import { PetForm } from '../../components/PetForm/PetForm';

function noop(): void {}

export function PetCreatePage() {
  const navigate = useNavigate();
  const form = usePetForm({
    onSaved: () => void navigate(paths.pets, { replace: true, state: toNoticeState(PET_CREATED_NOTICE) }),
    // Cadastro não tem "pet sumiu"
    onNotFound: noop,
  });

  return (
    <Page title="Cadastrar pet">
      <PetForm {...form} cancelTo={paths.pets} />
    </Page>
  );
}

import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

import { paths } from '@/navigation/paths';
import { readRequirementsLink, toRequirementsResumeState } from '@/navigation/requirements-return';
import { Page } from '@/shared/components/Page/Page';

import { usePetForm } from '../../../controllers/use-pet-form';
import { PET_CREATED_NOTICE, toNoticeState } from '../../../service/pet-navigation';
import { PetForm } from '../../components/PetForm/PetForm';

function noop(): void {}

export function PetCreatePage() {
  const navigate = useNavigate();
  const location = useLocation();
  // Aberta por uma linha do checklist de pendências (WC-006): salvar e cancelar voltam à origem, que reabre o
  // checklist. Aberta por "Cadastrar outro pet" do agendamento (WC-005, resume null): só volta, sem estado.
  // Lido uma vez; estado adulterado é ignorado (lista de pets, como sempre)
  const [link] = useState(() => readRequirementsLink(location.state));
  const returnState = link?.resume ? toRequirementsResumeState(link.resume) : undefined;
  const form = usePetForm({
    onSaved: () => {
      if (link) void navigate(link.returnTo, { replace: true, state: returnState });
      else void navigate(paths.pets, { replace: true, state: toNoticeState(PET_CREATED_NOTICE) });
    },
    // Cadastro não tem "pet sumiu"
    onNotFound: noop,
  });

  return (
    <Page title="Cadastrar pet">
      <PetForm {...form} cancelTo={link?.returnTo ?? paths.pets} cancelState={returnState} />
    </Page>
  );
}

import { appointmentDetailPath, buildPetPath, paths } from '@/navigation/paths';

import { useNextAppointment } from '../../../../controllers/use-next-appointment';
import { usePetsSummary } from '../../../../controllers/use-pets-summary';
import { NextAppointmentCard } from '../../../components/NextAppointmentCard/NextAppointmentCard';
import { PetsSummaryCard } from '../../../components/PetsSummaryCard/PetsSummaryCard';

// Seções só de quem tem sessão (próximo agendamento e meus pets), num chunk sob demanda (home-account-sections.ts):
// o visitante não baixa este código. A página monta só com sessão, então as queries de /me/appointments e /me/pets
// nem existem para o visitante e somem ao sair. A grade (lado a lado ≥ 768) é da página.
export function AccountSections() {
  const nextAppointment = useNextAppointment();
  const petsSummary = usePetsSummary();
  return (
    <>
      <NextAppointmentCard state={nextAppointment} getDetailsTo={appointmentDetailPath} exploreTo={paths.explore} />
      <PetsSummaryCard state={petsSummary} manageTo={paths.pets} addPetTo={paths.petNew} getPetTo={buildPetPath} />
    </>
  );
}

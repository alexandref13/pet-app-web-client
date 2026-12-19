import { Link } from 'react-router';

import { buildPetPath, paths } from '@/navigation/paths';
import { useRouteNotice } from '@/navigation/use-route-notice';
import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { EmptyState } from '@/shared/components/EmptyState/EmptyState';
import { ErrorState } from '@/shared/components/ErrorState/ErrorState';
import { PawIcon, PlusIcon } from '@/shared/components/Icon/icons';
import { Loading } from '@/shared/components/Loading/Loading';
import { Page } from '@/shared/components/Page/Page';

import {
  EMPTY_PETS_DESCRIPTION,
  EMPTY_PETS_TITLE,
  LOADING_PETS_LABEL,
  usePets,
} from '../../../controllers/use-pets';
import { PetCard } from '../../components/PetCard/PetCard';

import styles from './PetListPage.module.css';

export const ADD_PET_LABEL = 'Cadastrar pet';
export const ADD_PET_SHORT_LABEL = 'Novo';
// Só para o leitor de tela: abaixo de 768 o nome acessível é "Novo pet" (contém o texto visível, WCAG 2.5.3)
export const ADD_PET_SHORT_SUFFIX = ' pet';
export const ADD_ANOTHER_PET_LABEL = 'Cadastrar outro pet';

export function PetListPage() {
  const notice = useRouteNotice();
  const pets = usePets();

  let content;
  if (pets.isLoading) {
    content = <Loading label={LOADING_PETS_LABEL} />;
  } else if (pets.isError || !pets.cards) {
    content = <ErrorState message={pets.errorMessage} onRetry={pets.retry} />;
  } else if (pets.cards.length === 0) {
    content = (
      <EmptyState
        icon={<PawIcon />}
        title={EMPTY_PETS_TITLE}
        description={EMPTY_PETS_DESCRIPTION}
        action={<ButtonLink to={paths.petNew} label={ADD_PET_LABEL} />}
      />
    );
  } else {
    content = (
      <ul className={styles.grid}>
        {pets.cards.map((pet) => (
          <li key={pet.id} className={styles.item}>
            <PetCard pet={pet} to={buildPetPath(pet.id)} />
          </li>
        ))}
        {/* ≥ 1200 fecha a grade (abaixo disso a ação do cabeçalho basta e o cartão some) */}
        <li className={styles.addItem}>
          <Link to={paths.petNew} className={styles.addCard}>
            <span className={styles.addIcon} aria-hidden="true">
              <PlusIcon />
            </span>
            {ADD_ANOTHER_PET_LABEL}
          </Link>
        </li>
      </ul>
    );
  }

  return (
    <Page
      title="Meus pets"
      actions={
        <ButtonLink
          to={paths.petNew}
          label={ADD_PET_LABEL}
          shortLabel={ADD_PET_SHORT_LABEL}
          shortLabelSuffix={ADD_PET_SHORT_SUFFIX}
          icon={<PlusIcon />}
        />
      }
    >
      <p role="status" className={styles.notice}>
        {notice}
      </p>
      {content}
    </Page>
  );
}

import { useId } from 'react';
import { Link } from 'react-router';

import { Avatar } from '@/shared/components/Avatar/Avatar';
import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { EmptyState } from '@/shared/components/EmptyState/EmptyState';
import { ErrorState } from '@/shared/components/ErrorState/ErrorState';
import { ChevronRightIcon, PawIcon } from '@/shared/components/Icon/icons';
import { Loading } from '@/shared/components/Loading/Loading';

import type { PetsSummaryController } from '../../../controllers/use-pets-summary';
import {
  ADD_PET_LABEL,
  LOADING_PETS_LABEL,
  MANAGE_PETS_LABEL,
  MANAGE_PETS_SUFFIX,
  PETS_TITLE,
} from '../../../service/home-copy';
import { SectionHeading } from '../SectionHeading/SectionHeading';

import styles from './PetsSummaryCard.module.css';

type PetsSummaryCardProps = {
  state: PetsSummaryController;
  // Caminhos vindos da página (componentes não importam paths)
  manageTo: string;
  addPetTo: string;
  getPetTo: (petId: string) => string;
};

// "Meus pets" do Início (design v1 · 02, aside): quantos pets e os 3 primeiros como linhas (foto ou iniciais, nome,
// raça e porte) que abrem a ficha; sem pets, o convite para cadastrar
export function PetsSummaryCard({ state, manageTo, addPetTo, getPetTo }: PetsSummaryCardProps) {
  const titleId = useId();
  const { view } = state;

  let content;
  if (view?.isEmpty) {
    content = (
      <EmptyState
        icon={<PawIcon />}
        title={view.countLabel}
        headingLevel={3}
        action={<ButtonLink to={addPetTo} label={ADD_PET_LABEL} variant="secondary" />}
      />
    );
  } else if (view) {
    content = (
      <div className={styles.card}>
        <p className={styles.count}>{view.countLabel}</p>
        <ul className={styles.list}>
          {view.rows.map((row) => (
            <li key={row.id}>
              <Link to={getPetTo(row.id)} className={styles.row}>
                <Avatar photoUrl={row.photoUrl} initials={row.initials} />
                <span className={styles.text}>
                  <span className={styles.name}>{row.name}</span>{' '}
                  <span className={styles.subtitle}>{row.subtitle}</span>
                </span>
                <span className={styles.chevron} aria-hidden="true">
                  <ChevronRightIcon />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    );
  } else if (state.isError) {
    content = <ErrorState message={state.errorMessage} onRetry={state.retry} />;
  } else {
    content = <Loading label={LOADING_PETS_LABEL} />;
  }

  return (
    <section className={styles.section} aria-labelledby={titleId}>
      <SectionHeading
        id={titleId}
        title={PETS_TITLE}
        link={{ to: manageTo, label: MANAGE_PETS_LABEL, suffix: MANAGE_PETS_SUFFIX }}
      />
      {content}
    </section>
  );
}

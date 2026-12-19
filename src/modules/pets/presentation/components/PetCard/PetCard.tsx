import { Link } from 'react-router';

import { Avatar } from '@/shared/components/Avatar/Avatar';
import { StatusBadge } from '@/shared/components/StatusBadge/StatusBadge';

import { VACCINATED_BADGE, type PetCardView } from '../../../service/pet-labels';

import styles from './PetCard.module.css';

type PetCardProps = {
  pet: PetCardView;
  // Ficha do pet (caminho vindo da página)
  to: string;
};

// Cartão inteiro é um link só (design v1 · 11 Meus pets: .card + .store-row): nome, "Raça · Sexo" e os selos
export function PetCard({ pet, to }: PetCardProps) {
  return (
    <Link to={to} className={styles.card} aria-label={pet.accessibleName}>
      <Avatar photoUrl={pet.photoUrl} initials={pet.initials} />
      <div className={styles.body}>
        <h2 className={styles.name}>{pet.name}</h2>
        <span className={styles.subtitle}>{pet.subtitle}</span>
        <span className={styles.badges}>
          <span className={styles.badge}>{pet.sizeLabel}</span>
          {pet.isVaccinated ? <StatusBadge tone="success" label={VACCINATED_BADGE} /> : null}
        </span>
      </div>
    </Link>
  );
}

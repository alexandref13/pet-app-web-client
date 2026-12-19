import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { EmptyState } from '@/shared/components/EmptyState/EmptyState';

import { PET_NOT_FOUND_NOTICE } from '../../../service/pet-navigation';

type PetNotFoundProps = {
  // Lista de pets (caminho vindo da página)
  backTo: string;
};

// Pet excluído, de outra conta ou com id inválido (ficha e edição)
export function PetNotFound({ backTo }: PetNotFoundProps) {
  return (
    <EmptyState
      title={PET_NOT_FOUND_NOTICE}
      description="Ele pode ter sido excluído."
      action={<ButtonLink to={backTo} label="Voltar para a lista" />}
    />
  );
}

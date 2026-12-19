import { useId } from 'react';

import { Button } from '@/shared/components/Button/Button';
import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { StatusBadge } from '@/shared/components/StatusBadge/StatusBadge';

import type { AddressView } from '../../../service/account-formatters';
import { DEFAULT_ADDRESS_BADGE } from '../../../service/account-texts';

import styles from './AddressCard.module.css';

type AddressCardProps = {
  address: AddressView;
  // Formulário de edição (caminho vindo da página)
  editTo: string;
  // Ação deste cartão em andamento ("Tornar padrão" mostra o carregando)
  isPending: boolean;
  // Alguma ação da lista em andamento (deste ou de outro cartão): os botões ficam desabilitados até ela terminar
  isBusy: boolean;
  onMakeDefault: (address: AddressView) => void;
  onDelete: (address: AddressView) => void;
};

// Endereço da lista: título (apelido ou "Endereço N"), selo "Padrão", linhas e ações. Os nomes das ações começam
// pelo texto visível e levam o título (WCAG 2.5.3): "Editar Casa", "Tornar padrão: Casa", "Excluir Casa".
export function AddressCard({ address, editTo, isPending, isBusy, onMakeDefault, onDelete }: AddressCardProps) {
  const titleId = useId();
  return (
    <article className={styles.card} aria-labelledby={titleId}>
      <div className={styles.header}>
        <h2 id={titleId} className={styles.title}>
          {address.title}
        </h2>
        {address.isDefault ? <StatusBadge tone="success" label={DEFAULT_ADDRESS_BADGE} /> : null}
      </div>
      <p className={styles.lines}>
        {address.lines.map((line) => (
          <span key={line} className={styles.line}>
            {line}
          </span>
        ))}
      </p>
      <div className={styles.actions}>
        <ButtonLink to={editTo} label="Editar" variant="secondary" aria-label={`Editar ${address.title}`} />
        {address.isDefault ? null : (
          <Button
            label="Tornar padrão"
            variant="secondary"
            aria-label={`Tornar padrão: ${address.title}`}
            disabled={isBusy}
            isLoading={isPending}
            onClick={() => onMakeDefault(address)}
          />
        )}
        <Button
          label="Excluir"
          variant="danger"
          aria-label={`Excluir ${address.title}`}
          aria-haspopup="dialog"
          disabled={isBusy}
          onClick={() => onDelete(address)}
        />
      </div>
    </article>
  );
}

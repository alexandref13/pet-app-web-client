import { useId, type Ref } from 'react';

import { Avatar } from '@/shared/components/Avatar/Avatar';

import type { PetOptionView } from '../../../service/booking-formatters';
import styles from '../pick-card.module.css';

type PetOptionProps = {
  name: string;
  option: PetOptionView;
  checked: boolean;
  invalid: boolean;
  onChange: (petId: string) => void;
  inputRef?: Ref<HTMLInputElement>;
};

// Pet como cartão de rádio: nome + "raça · porte" como nome acessível; porte não atendido = desabilitado com o
// motivo ligado por aria-describedby
export function PetOption({ name, option, checked, invalid, onChange, inputRef }: PetOptionProps) {
  const id = useId();
  const nameId = `${id}-name`;
  const subtitleId = `${id}-subtitle`;
  const reasonId = `${id}-reason`;
  return (
    <label className={styles.card}>
      <input
        ref={inputRef}
        className={styles.input}
        type="radio"
        name={name}
        value={option.id}
        checked={checked}
        disabled={option.isDisabled}
        aria-labelledby={`${nameId} ${subtitleId}`}
        aria-describedby={option.reason ? reasonId : undefined}
        aria-invalid={invalid ? true : undefined}
        onChange={() => onChange(option.id)}
      />
      <span className={styles.face}>
        <Avatar photoUrl={option.photoUrl} initials={option.initials} />
        <span className={styles.text}>
          <span id={nameId} className={styles.name}>
            {option.name}
          </span>
          <span id={subtitleId} className={styles.subtitle}>
            {option.subtitle}
          </span>
          {option.reason ? (
            <span id={reasonId} className={styles.reason}>
              {option.reason}
            </span>
          ) : null}
        </span>
        <span className={styles.radio} aria-hidden="true" />
      </span>
    </label>
  );
}

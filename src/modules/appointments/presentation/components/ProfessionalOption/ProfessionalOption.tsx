import { useId, type Ref } from 'react';

import { Avatar } from '@/shared/components/Avatar/Avatar';
import { SparkleIcon } from '@/shared/components/Icon/icons';

import type { ProfessionalOptionView } from '../../../service/booking-professional';
import styles from '../pick-card.module.css';

type ProfessionalOptionProps = {
  name: string;
  option: ProfessionalOptionView;
  checked: boolean;
  invalid: boolean;
  onChange: (value: string) => void;
  inputRef?: Ref<HTMLInputElement>;
};

// Profissional como cartão de rádio; "Sem preferência" com o ícone e o subtítulo "Qualquer profissional disponível"
export function ProfessionalOption({ name, option, checked, invalid, onChange, inputRef }: ProfessionalOptionProps) {
  const id = useId();
  const nameId = `${id}-name`;
  const subtitleId = `${id}-subtitle`;
  return (
    <label className={styles.card}>
      <input
        ref={inputRef}
        className={styles.input}
        type="radio"
        name={name}
        value={option.value}
        checked={checked}
        aria-labelledby={option.subtitle ? `${nameId} ${subtitleId}` : nameId}
        aria-invalid={invalid ? true : undefined}
        onChange={() => onChange(option.value)}
      />
      <span className={styles.face}>
        {option.isNoPreference ? (
          <span className={styles.tile} aria-hidden="true">
            <SparkleIcon />
          </span>
        ) : (
          <Avatar photoUrl={option.photoUrl} initials={option.initials} />
        )}
        <span className={styles.text}>
          <span id={nameId} className={styles.name}>
            {option.label}
          </span>
          {option.subtitle ? (
            <span id={subtitleId} className={styles.subtitle}>
              {option.subtitle}
            </span>
          ) : null}
        </span>
        <span className={styles.radio} aria-hidden="true" />
      </span>
    </label>
  );
}

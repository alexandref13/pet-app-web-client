import { useId, useRef, type RefObject } from 'react';

import { THEME_PREFERENCES, type ThemePreference } from '@/data/models/ui-preferences';
import { Button } from '@/shared/components/Button/Button';
import { Dialog } from '@/shared/components/Dialog/Dialog';
import { MonitorIcon, MoonIcon, SunIcon } from '@/shared/components/Icon/icons';

import {
  THEME_CLOSE_LABEL,
  THEME_DIALOG_TITLE,
  THEME_HINT,
  THEME_LEGEND,
  THEME_OPTION_LABELS,
  THEME_SYSTEM_HINT,
} from './theme-texts';
import styles from './ThemeControl.module.css';

const OPTION_ICONS = { system: <MonitorIcon />, light: <SunIcon />, dark: <MoonIcon /> } as const;

type ThemeDialogProps = {
  isOpen: boolean;
  preference: ThemePreference;
  onChange: (preference: ThemePreference) => void;
  onClose: () => void;
  // Foco ao fechar: o botão do cabeçalho (o Safari não foca botões no clique)
  openerRef: RefObject<HTMLButtonElement | null>;
};

// Escolher aplica e grava na hora (sem "Salvar"); carregado sob demanda na primeira vez que abre
export function ThemeDialog({ isOpen, preference, onChange, onClose, openerRef }: ThemeDialogProps) {
  const checkedRef = useRef<HTMLInputElement>(null);
  const groupName = useId();
  const hintId = useId();

  return (
    <Dialog
      isOpen={isOpen}
      title={THEME_DIALOG_TITLE}
      onClose={onClose}
      initialFocusRef={checkedRef}
      focusAfterCloseRef={openerRef}
    >
      <div className={styles.content}>
        <fieldset className={styles.group} aria-describedby={hintId}>
          <legend className={styles.legend}>{THEME_LEGEND}</legend>
          {THEME_PREFERENCES.map((option) => (
            <label key={option} className={styles.option}>
              <input
                ref={option === preference ? checkedRef : undefined}
                type="radio"
                name={groupName}
                value={option}
                checked={option === preference}
                onChange={() => onChange(option)}
              />
              <span className={styles.optionIcon} aria-hidden="true">
                {OPTION_ICONS[option]}
              </span>
              {THEME_OPTION_LABELS[option]}
            </label>
          ))}
        </fieldset>
        <p id={hintId} className={styles.hint}>
          {THEME_HINT}
        </p>
        <p className={styles.hint}>{THEME_SYSTEM_HINT}</p>
        <div className={styles.actions}>
          <Button label={THEME_CLOSE_LABEL} variant="secondary" onClick={onClose} />
        </div>
      </div>
    </Dialog>
  );
}

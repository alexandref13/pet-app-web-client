import { CheckIcon } from '@/shared/components/Icon/icons';

import styles from './Stepper.module.css';

type StepperProps = {
  // Nome da lista ("Etapas do agendamento")
  label: string;
  steps: readonly string[];
  // Passo atual, a partir de 1
  current: number;
  // Complemento lido nos passos já feitos (", concluída")
  doneSuffix: string;
};

// Indicador de passos (design v1 frames 05–07): uma lista ordenada com aria-current="step" no atual. Abaixo de 768
// são só traços (os nomes ficam para o leitor de tela); a partir de 768, número ou ✓ + nome.
export function Stepper({ label, steps, current, doneSuffix }: StepperProps) {
  return (
    <ol className={styles.stepper} aria-label={label}>
      {steps.map((step, index) => {
        const position = index + 1;
        const isDone = position < current;
        const isCurrent = position === current;
        const state = isDone ? styles.done : isCurrent ? styles.current : '';
        return (
          <li key={step} className={`${styles.step} ${state}`} aria-current={isCurrent ? 'step' : undefined}>
            <span className={styles.marker} aria-hidden="true">
              {isDone ? <CheckIcon /> : position}
            </span>
            <span className={styles.label}>
              {step}
              {isDone ? <span className="visually-hidden">, {doneSuffix}</span> : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

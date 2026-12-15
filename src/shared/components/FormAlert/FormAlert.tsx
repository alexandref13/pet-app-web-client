import { AlertCircleIcon, InfoIcon } from '@/shared/components/Icon/icons';

import styles from './FormAlert.module.css';

type FormAlertProps = {
  message: string;
  tone: 'error' | 'info';
};

// Mensagem geral do formulário ou aviso de sessão; sempre anunciada ao leitor de tela. O ícone é decorativo:
// o tom também vai no texto da mensagem, nunca só na cor.
export function FormAlert({ message, tone }: FormAlertProps) {
  return (
    <p role="alert" className={`${styles.alert} ${styles[tone]}`}>
      {tone === 'error' ? <AlertCircleIcon /> : <InfoIcon />}
      {message}
    </p>
  );
}

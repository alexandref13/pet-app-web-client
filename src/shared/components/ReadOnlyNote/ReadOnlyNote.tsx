import { InfoIcon } from '@/shared/components/Icon/icons';

import styles from './ReadOnlyNote.module.css';

type ReadOnlyNoteProps = {
  message: string;
};

// Nota estática (não é região viva): explica por que a tela não tem ações de escrita
export function ReadOnlyNote({ message }: ReadOnlyNoteProps) {
  return (
    <p className={styles.note}>
      <InfoIcon />
      {message}
    </p>
  );
}

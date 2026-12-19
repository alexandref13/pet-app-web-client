import type { Ref } from 'react';

import { CloseIcon, SearchIcon } from '@/shared/components/Icon/icons';
import { TextField } from '@/shared/components/TextField/TextField';

import { MAX_SEARCH_LENGTH } from '../../../service/explore-params';

import styles from './StoreSearch.module.css';

export const STORE_SEARCH_LABEL = 'Buscar pet shop';
export const CLEAR_SEARCH_BUTTON_LABEL = 'Limpar busca';

type StoreSearchProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onClear: () => void;
  inputRef?: Ref<HTMLInputElement>;
};

// Busca por nome da loja: Enter aplica na hora e a digitação aplica sozinha após uma pausa (sem botão de enviar).
// ≥ 1024 o formulário vira o cartão da coluna da esquerda (o CSS da página posiciona; um só campo no DOM).
export function StoreSearch({ value, onChange, onSubmit, onClear, inputRef }: StoreSearchProps) {
  return (
    <form
      className={styles.search}
      role="search"
      aria-label={STORE_SEARCH_LABEL}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <TextField
        ref={inputRef}
        label={STORE_SEARCH_LABEL}
        type="search"
        enterKeyHint="search"
        maxLength={MAX_SEARCH_LENGTH}
        autoComplete="off"
        spellCheck={false}
        icon={<SearchIcon />}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        accessory={
          value !== '' ? (
            <button type="button" className={styles.clear} aria-label={CLEAR_SEARCH_BUTTON_LABEL} onClick={onClear}>
              <CloseIcon />
            </button>
          ) : undefined
        }
      />
    </form>
  );
}

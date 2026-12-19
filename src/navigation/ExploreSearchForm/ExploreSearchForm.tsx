import { useId, type FormEvent } from 'react';
import { useNavigate } from 'react-router';

import { MAX_SEARCH_LENGTH, toExploreSearch } from '@/modules/stores/service/explore-params';
import { SearchIcon } from '@/shared/components/Icon/icons';

import { paths } from '../paths';
import { SEARCH_LABEL, SEARCH_SUBMIT_LABEL } from '../SiteLayout/layout-texts';

import styles from './ExploreSearchForm.module.css';

const SEARCH_FIELD_NAME = 'busca';

export type ExploreSearchVariant = 'header' | 'hero';

type ExploreSearchFormProps = {
  // 'header': pílula do cabeçalho (só ≥ 1024, botão só com ícone); 'hero': campo grande do Início (todas as larguras;
  // ≥ 768 o botão mostra "Buscar")
  variant: ExploreSearchVariant;
};

// Busca de pet shop: Enter ou "Buscar" abrem Explorar com o termo (aparado, até MAX_SEARCH_LENGTH; vazio → Explorar
// sem busca). Um só campo de busca por tela: Explorar tem o próprio e o Início usa a variante 'hero'.
export function ExploreSearchForm({ variant }: ExploreSearchFormProps) {
  const navigate = useNavigate();
  const inputId = useId();
  const isHero = variant === 'hero';

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get(SEARCH_FIELD_NAME);
    const term = typeof value === 'string' ? value.trim().slice(0, MAX_SEARCH_LENGTH).trim() : '';
    void navigate({ pathname: paths.explore, search: toExploreSearch({ term, page: 1 }) });
  };

  return (
    <form
      role="search"
      aria-label={SEARCH_LABEL}
      className={`${styles.search} ${isHero ? styles.inHero : styles.inHeader}`}
      noValidate
      onSubmit={submit}
    >
      {isHero ? (
        <span className={styles.leadingIcon} aria-hidden="true">
          <SearchIcon />
        </span>
      ) : null}
      <label htmlFor={inputId} className="visually-hidden">
        {SEARCH_LABEL}
      </label>
      <input
        id={inputId}
        name={SEARCH_FIELD_NAME}
        type="search"
        enterKeyHint="search"
        maxLength={MAX_SEARCH_LENGTH}
        autoComplete="off"
        spellCheck={false}
        placeholder={SEARCH_LABEL}
        className={styles.input}
      />
      <button type="submit" className={styles.submit}>
        <span className={styles.submitIcon} aria-hidden="true">
          <SearchIcon />
        </span>
        <span className={styles.submitLabel}>{SEARCH_SUBMIT_LABEL}</span>
      </button>
    </form>
  );
}

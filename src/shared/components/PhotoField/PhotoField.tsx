import { useId, useMemo, useRef, useState, useSyncExternalStore, type ChangeEvent, type Ref } from 'react';

import { Button } from '@/shared/components/Button/Button';
import { ACCEPTED_IMAGE_TYPES, type PhotoChange } from '@/data/models/image';
import { PHOTO_PREVIEW_SIZE_PX } from '@/shared/theme/image-sizes';

import styles from './PhotoField.module.css';

type PhotoFieldProps = {
  label: string;
  // Texto alternativo do preview (ex.: "Foto do produto")
  previewAlt: string;
  // Foto já salva no item (URL do backend), mostrada enquanto o rascunho for "keep"
  currentImageUrl: string | null;
  draft: PhotoChange;
  // Aviso do que acontece ao salvar (anunciado com role="status")
  status: string | null;
  error?: string;
  disabled?: boolean;
  onSelectFile: (file: File) => void;
  onRemove: () => void;
  buttonRef?: Ref<HTMLButtonElement>;
};

type ObjectUrlStore = {
  subscribe: (onChange: () => void) => () => void;
  getSnapshot: () => string | null;
};

// A URL local nasce na assinatura e é revogada ao cancelar a assinatura (trocar de arquivo, desmontar,
// e o ciclo extra do StrictMode, que assina de novo e recria a URL)
function createObjectUrlStore(file: File | null): ObjectUrlStore {
  let url: string | null = null;
  return {
    subscribe(onChange) {
      if (!file) return () => undefined;
      url = URL.createObjectURL(file);
      onChange();
      return () => {
        if (url) URL.revokeObjectURL(url);
        url = null;
      };
    },
    getSnapshot: () => url,
  };
}

function useObjectUrl(file: File | null): string | null {
  const store = useMemo(() => createObjectUrlStore(file), [file]);
  return useSyncExternalStore(store.subscribe, store.getSnapshot, () => null);
}

type PreviewProps = { url: string | null; alt: string };

// key={url}: uma imagem nova começa sem a marca de "falhou"
function Preview({ url, alt }: PreviewProps) {
  const [failed, setFailed] = useState(false);
  if (!url || failed) {
    return (
      <div className={styles.placeholder}>
        <span aria-hidden="true" className={styles.placeholderIcon} />
        <span>Sem foto</span>
      </div>
    );
  }
  return (
    <img
      className={styles.preview}
      src={url}
      alt={alt}
      width={PHOTO_PREVIEW_SIZE_PX}
      height={PHOTO_PREVIEW_SIZE_PX}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}

// Escolher / trocar / remover a foto. Nada é enviado aqui: o envio acontece ao salvar o formulário.
export function PhotoField({
  label,
  previewAlt,
  currentImageUrl,
  draft,
  status,
  error,
  disabled = false,
  onSelectFile,
  onRemove,
  buttonRef,
}: PhotoFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const statusId = useId();
  const objectUrl = useObjectUrl(draft.type === 'replace' ? draft.file : null);

  let previewUrl: string | null = null;
  let hasPhoto = false;
  if (draft.type === 'replace') {
    previewUrl = objectUrl;
    hasPhoto = true;
  } else if (draft.type === 'keep') {
    previewUrl = currentImageUrl;
    hasPhoto = currentImageUrl !== null;
  }

  const describedBy = [error ? errorId : null, status ? statusId : null].filter(Boolean).join(' ');

  const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0];
    // Limpa o valor: escolher o mesmo arquivo de novo dispara change outra vez
    event.target.value = '';
    if (file) onSelectFile(file);
  };

  return (
    <fieldset className={styles.field}>
      <legend className={styles.legend}>{label}</legend>
      <Preview key={previewUrl ?? 'none'} url={previewUrl} alt={previewAlt} />
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES.join(',')}
        hidden
        aria-label="Arquivo da foto"
        disabled={disabled}
        onChange={handleChange}
      />
      <div className={styles.actions}>
        <Button
          ref={buttonRef}
          label={hasPhoto ? 'Trocar foto' : 'Escolher foto'}
          variant="secondary"
          disabled={disabled}
          aria-describedby={describedBy || undefined}
          onClick={() => inputRef.current?.click()}
        />
        {hasPhoto ? <Button label="Remover foto" variant="secondary" disabled={disabled} onClick={onRemove} /> : null}
      </div>
      <p id={statusId} role="status" className={styles.status}>
        {status}
      </p>
      {error ? (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

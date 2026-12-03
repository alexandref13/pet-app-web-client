import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

import { isApiError } from '@/data/datasource/api-error';
import { snakeToCamelPath } from '@/shared/utils/snake-to-camel';

/**
 * Aplica os details do 422 do backend (campos em snake_case, ex.: "address.zip_code") nos campos do RHF.
 * Com `knownFields`, só aplica os que existem no formulário (ex.: "address" sozinho não existe).
 * Retorna true se algum campo recebeu erro; senão o chamador mostra a mensagem geral.
 */
export function applyApiFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  knownFields?: readonly string[],
): boolean {
  if (!isApiError(error)) return false;
  let applied = false;
  error.details.forEach(({ field, message }) => {
    // Índice final de lista ("available_weekdays[0]") aponta para o campo da lista
    const path = snakeToCamelPath(field.replace(/\[\d+\]$/, ''));
    if (knownFields && !knownFields.includes(path)) return;
    setError(path as Path<T>, { type: 'server', message });
    applied = true;
  });
  return applied;
}

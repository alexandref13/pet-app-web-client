import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useForm } from 'react-hook-form';

import { applyApiFieldErrors } from '@/shared/helpers/apply-api-field-errors';
import { getErrorMessage, getErrorMessageWithRetry } from '@/shared/helpers/get-error-message';
import { ADDRESS_NOT_FOUND, hasApiErrorCode } from '@/shared/helpers/has-api-error-code';
import {
  validateAddressLabel,
  validateAddressNumber,
  validateCity,
  validateComplement,
  validateNeighborhood,
  validateState,
  validateStreet,
  validateZipCode,
} from '@/shared/validation/address-validation';

import type { UserAddress } from '../data/models/address';
import { addressesKeys } from '../data/queries/addresses-keys';
import { useCreateAddressMutation, useUpdateAddressMutation } from '../data/queries/use-address-mutations';
import { useAddressesQuery } from '../data/queries/use-addresses-query';
import {
  ADDRESS_FORM_FIELDS,
  EMPTY_ADDRESS_FORM_VALUES,
  toAddressFormValues,
  toAddressInput,
  type AddressFormValues,
} from '../service/address-form-mapper';
import { ADDRESS_CREATED_NOTICE, ADDRESS_UPDATED_NOTICE } from '../service/account-texts';

export const LOADING_ADDRESS_LABEL = 'Carregando endereço';

// Página do formulário: a lista de endereços decide o pré-preenchimento da edição (não há GET por id) e se a
// opção "Usar como endereço padrão" aparece no cadastro (o primeiro endereço é sempre o padrão)
export function useAddressFormPage(addressId: string | undefined) {
  const queryClient = useQueryClient();
  const query = useAddressesQuery();
  const addresses = query.data;
  const address = addressId && addresses ? (addresses.find((item) => item.id === addressId) ?? null) : null;
  const isEdit = addressId !== undefined;
  // Só uma lista buscada depois que a página abriu decide "não encontrado": o cache (fresco por até 5 min) pode ser
  // de antes de o endereço ser criado em outra aba
  // isFetchedAfterMount também conta uma busca que falhou: só a que deu certo decide
  const isFetchedSinceOpen = query.isFetchedAfterMount && !query.isError;
  const isMissing = isEdit && addresses !== undefined && address === null && !query.isFetching;
  const shouldRefetch = isMissing && !isFetchedSinceOpen;
  // Uma vez só: se a nova busca falhar, o erro aparece (com "Tentar novamente") em vez de buscar em laço
  const hasRefetchedRef = useRef(false);
  const { refetch } = query;
  // Antes de voltar com "não encontrado": a lista é buscada de novo na página de destino
  const invalidateList = useCallback(
    // Sem buscar daqui (a página está saindo): a lista busca ao montar
    () => void queryClient.invalidateQueries({ queryKey: addressesKeys.list(), refetchType: 'none' }),
    [queryClient],
  );
  useEffect(() => {
    if (!shouldRefetch || hasRefetchedRef.current) return;
    hasRefetchedRef.current = true;
    void refetch();
  }, [shouldRefetch, refetch]);

  return {
    isEdit,
    address,
    // Lista recém-buscada (depois de abrir a página) sem o id: excluído em outra aba ou link velho
    isNotFound: isMissing && isFetchedSinceOpen,
    isLoading: query.isPending,
    // Edição precisa da lista (e de uma lista nova quando o id faltava no cache); o cadastro segue sem ela
    isLoadError: isEdit && query.isError && address === null && !query.isFetching,
    loadErrorMessage: getErrorMessage(query.error),
    retry: () => void refetch(),
    canChooseDefault: !isEdit && addresses !== undefined && addresses.length > 0,
    invalidateList,
  };
}

type UseAddressFormParams = {
  // Ausente = cadastro
  address?: UserAddress;
  canChooseDefault: boolean;
  // Aviso da lista ("Endereço cadastrado." / "Endereço atualizado.")
  onSaved: (notice: string) => void;
  // Edição: o endereço sumiu (ADDRESS_NOT_FOUND ao salvar)
  onNotFound: () => void;
};

const rules = {
  label: validateAddressLabel,
  zipCode: validateZipCode,
  street: validateStreet,
  number: validateAddressNumber,
  complement: validateComplement,
  neighborhood: validateNeighborhood,
  city: validateCity,
  state: validateState,
};

export function useAddressForm({ address, canChooseDefault, onSaved, onNotFound }: UseAddressFormParams) {
  const mode = address ? 'edit' : 'create';
  const create = useCreateAddressMutation();
  const update = useUpdateAddressMutation();
  const { register, handleSubmit, setError, setFocus, getFieldState, formState } = useForm<AddressFormValues>({
    defaultValues: address ? toAddressFormValues(address) : EMPTY_ADDRESS_FORM_VALUES,
  });
  const [formError, setFormError] = useState<string | null>(null);
  const isSubmittingRef = useRef(false);

  // Ordem de registro = ordem do formulário (o RHF foca o primeiro inválido nessa ordem)
  const fields = {
    label: register('label', { validate: rules.label }),
    zipCode: register('zipCode', { validate: rules.zipCode }),
    street: register('street', { validate: rules.street }),
    number: register('number', { validate: rules.number }),
    complement: register('complement', { validate: rules.complement }),
    neighborhood: register('neighborhood', { validate: rules.neighborhood }),
    city: register('city', { validate: rules.city }),
    state: register('state', { validate: rules.state }),
    isDefault: register('isDefault'),
  };

  const focusFirstInvalid = (): void => {
    const first = ADDRESS_FORM_FIELDS.find((field) => getFieldState(field).error !== undefined);
    if (first) setFocus(first);
  };

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setFormError(null);
    // Salvo (ou sumiu): a página sai e a guarda continua presa até lá
    let isLeaving = false;
    const handleValidSubmit = handleSubmit(async (values) => {
      const input = toAddressInput(values, mode);
      try {
        if (address) await update.mutateAsync({ id: address.id, input });
        else await create.mutateAsync(input);
      } catch (error) {
        if (address && hasApiErrorCode(error, ADDRESS_NOT_FOUND)) {
          // Excluído em outra aba: volta para a lista (já recarregada) com o aviso
          isLeaving = true;
          onNotFound();
        } else if (applyApiFieldErrors(error, setError, ADDRESS_FORM_FIELDS)) {
          focusFirstInvalid();
        } else {
          // 409 ADDRESS_LIMIT_REACHED e demais: a mensagem do backend
          setFormError(getErrorMessageWithRetry(error));
        }
        return;
      }
      isLeaving = true;
      onSaved(address ? ADDRESS_UPDATED_NOTICE : ADDRESS_CREATED_NOTICE);
    });
    void handleValidSubmit().finally(() => {
      if (!isLeaving) isSubmittingRef.current = false;
    });
  };

  return {
    fields,
    errors: formState.errors,
    submit,
    isSubmitting: formState.isSubmitting,
    formError,
    canChooseDefault: mode === 'create' && canChooseDefault,
  };
}

export type AddressFormController = ReturnType<typeof useAddressForm>;

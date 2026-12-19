import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router';

import { paths } from '@/navigation/paths';
import { ErrorState } from '@/shared/components/ErrorState/ErrorState';
import { Loading } from '@/shared/components/Loading/Loading';
import { Page } from '@/shared/components/Page/Page';

import { LOADING_ADDRESS_LABEL, useAddressForm, useAddressFormPage } from '../../../controllers/use-address-form';
import type { UserAddress } from '../../../data/models/address';
import {
  ADDRESS_NOT_FOUND_NOTICE,
  EDIT_ADDRESS_TITLE,
  NEW_ADDRESS_TITLE,
  toNoticeState,
} from '../../../service/account-texts';
import { AddressForm } from '../../components/AddressForm/AddressForm';

type AddressFormSectionProps = {
  address?: UserAddress;
  canChooseDefault: boolean;
};

// Componente à parte: na edição o formulário só monta com o endereço da lista e é pré-preenchido uma vez (key = id)
function AddressFormSection({ address, canChooseDefault }: AddressFormSectionProps) {
  const navigate = useNavigate();
  const form = useAddressForm({
    address,
    canChooseDefault,
    onSaved: (notice) => void navigate(paths.accountAddresses, { replace: true, state: toNoticeState(notice) }),
    onNotFound: () =>
      void navigate(paths.accountAddresses, { replace: true, state: toNoticeState(ADDRESS_NOT_FOUND_NOTICE) }),
  });
  return <AddressForm {...form} cancelTo={paths.accountAddresses} />;
}

// /conta/enderecos/novo e /conta/enderecos/:addressId
export function AddressFormPage() {
  const { addressId } = useParams<{ addressId: string }>();
  const navigate = useNavigate();
  const page = useAddressFormPage(addressId);

  // Endereço que não está na lista buscada depois de abrir a página: volta para a lista (recarregada) com o aviso
  const { isNotFound, invalidateList } = page;
  useEffect(() => {
    if (!isNotFound) return;
    invalidateList();
    void navigate(paths.accountAddresses, { replace: true, state: toNoticeState(ADDRESS_NOT_FOUND_NOTICE) });
  }, [isNotFound, invalidateList, navigate]);

  let content;
  if (page.isLoadError) {
    content = <ErrorState message={page.loadErrorMessage} onRetry={page.retry} />;
  } else if (page.isLoading || page.isNotFound || (page.isEdit && !page.address)) {
    content = <Loading label={LOADING_ADDRESS_LABEL} />;
  } else {
    content = (
      <AddressFormSection
        key={page.address?.id ?? 'new'}
        address={page.address ?? undefined}
        canChooseDefault={page.canChooseDefault}
      />
    );
  }

  return <Page title={page.isEdit ? EDIT_ADDRESS_TITLE : NEW_ADDRESS_TITLE}>{content}</Page>;
}

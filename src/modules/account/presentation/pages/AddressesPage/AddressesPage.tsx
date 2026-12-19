import { buildAccountAddressEditPath, paths } from '@/navigation/paths';
import { useRouteNotice } from '@/navigation/use-route-notice';
import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog/ConfirmDialog';
import { EmptyState } from '@/shared/components/EmptyState/EmptyState';
import { ErrorState } from '@/shared/components/ErrorState/ErrorState';
import { FormAlert } from '@/shared/components/FormAlert/FormAlert';
import { MapPinIcon, PlusIcon } from '@/shared/components/Icon/icons';
import { Loading } from '@/shared/components/Loading/Loading';
import { Page } from '@/shared/components/Page/Page';

import { useAddresses } from '../../../controllers/use-addresses';
import {
  ADD_ADDRESS_LABEL,
  ADDRESS_LIMIT_NOTE,
  ADDRESSES_TITLE,
  DELETE_ADDRESS_CONFIRM,
  DELETE_ADDRESS_TITLE,
  EMPTY_ADDRESSES_ACTION,
  EMPTY_ADDRESSES_DESCRIPTION,
  EMPTY_ADDRESSES_TITLE,
  LOADING_ADDRESSES_LABEL,
} from '../../../service/account-texts';
import { AddressCard } from '../../components/AddressCard/AddressCard';

import styles from './AddressesPage.module.css';

export function AddressesPage() {
  const notice = useRouteNotice();
  const list = useAddresses();
  const addresses = list.addresses;
  const isFull = addresses !== null && !list.canAdd;

  let content;
  if (list.isLoading) {
    content = <Loading label={LOADING_ADDRESSES_LABEL} />;
  } else if (list.isError || !addresses) {
    content = <ErrorState message={list.errorMessage} onRetry={list.retry} />;
  } else if (addresses.length === 0) {
    content = (
      <EmptyState
        icon={<MapPinIcon />}
        title={EMPTY_ADDRESSES_TITLE}
        description={EMPTY_ADDRESSES_DESCRIPTION}
        action={<ButtonLink to={paths.accountAddressNew} label={EMPTY_ADDRESSES_ACTION} />}
      />
    );
  } else {
    content = (
      <ul className={styles.list}>
        {addresses.map((address) => (
          <li key={address.id}>
            <AddressCard
              address={address}
              editTo={buildAccountAddressEditPath(address.id)}
              isPending={list.pendingId === address.id}
              isBusy={list.pendingId !== null}
              onMakeDefault={list.makeDefault}
              onDelete={list.requestDelete}
            />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <Page
      title={ADDRESSES_TITLE}
      titleRef={list.titleRef}
      actions={
        list.canAdd && addresses !== null && addresses.length > 0 ? (
          <ButtonLink to={paths.accountAddressNew} label={ADD_ADDRESS_LABEL} icon={<PlusIcon />} />
        ) : null
      }
    >
      {/* Aviso da navegação (salvo, não encontrado) ou resultado de uma ação da lista */}
      <p role="status" className={styles.notice}>
        {list.status ?? notice}
      </p>
      {list.error ? <FormAlert message={list.error} tone="error" /> : null}
      {isFull ? <p className={styles.limit}>{ADDRESS_LIMIT_NOTE}</p> : null}
      {content}
      <ConfirmDialog
        isOpen={list.toDelete !== null}
        title={DELETE_ADDRESS_TITLE}
        description={list.toDelete?.deleteDescription}
        confirmLabel={DELETE_ADDRESS_CONFIRM}
        confirmVariant="danger"
        isConfirming={list.isDeleting}
        onConfirm={list.confirmDelete}
        onCancel={list.cancelDelete}
      />
    </Page>
  );
}

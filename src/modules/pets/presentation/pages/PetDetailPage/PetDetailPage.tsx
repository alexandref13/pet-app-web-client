import { useRef } from 'react';
import { useNavigate, useParams } from 'react-router';

import { buildPetEditPath, paths } from '@/navigation/paths';
import { useRouteNotice } from '@/navigation/use-route-notice';
import { Button } from '@/shared/components/Button/Button';
import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { ConfirmDialog } from '@/shared/components/ConfirmDialog/ConfirmDialog';
import { ErrorState } from '@/shared/components/ErrorState/ErrorState';
import { FormAlert } from '@/shared/components/FormAlert/FormAlert';
import { Loading } from '@/shared/components/Loading/Loading';
import { Page } from '@/shared/components/Page/Page';

import {
  DELETE_PET_CONFIRM,
  DELETE_PET_DESCRIPTION,
  deletePetTitle,
  useDeletePet,
} from '../../../controllers/use-delete-pet';
import { LOADING_PET_LABEL, usePetDetail } from '../../../controllers/use-pet-detail';
import { toNoticeState } from '../../../service/pet-navigation';
import { PetAvatar } from '../../components/PetAvatar/PetAvatar';
import { PetNotFound } from '../../components/PetNotFound/PetNotFound';

import styles from './PetDetailPage.module.css';

export const DETAIL_FALLBACK_TITLE = 'Meus pets';

export function PetDetailPage() {
  const { petId = '' } = useParams<{ petId: string }>();
  const navigate = useNavigate();
  const notice = useRouteNotice();
  const detail = usePetDetail(petId);
  const deleteButtonRef = useRef<HTMLButtonElement>(null);
  const remove = useDeletePet({
    petId,
    onDeleted: (deletedNotice) => void navigate(paths.pets, { replace: true, state: toNoticeState(deletedNotice) }),
  });

  const view = detail.view;
  let content;
  if (detail.isNotFound) {
    content = <PetNotFound backTo={paths.pets} />;
  } else if (detail.isError) {
    content = <ErrorState message={detail.errorMessage ?? undefined} onRetry={detail.retry} />;
  } else if (!view) {
    content = <Loading label={LOADING_PET_LABEL} />;
  } else {
    content = (
      <>
        {remove.error ? <FormAlert message={remove.error} tone="error" /> : null}
        <div className={styles.profile}>
          <PetAvatar photoUrl={view.photoUrl} initials={view.initials} />
          <dl className={styles.stats}>
            {view.stats.map((row) => (
              <div key={row.label} className={styles.stat}>
                <dt className={styles.statLabel}>{row.label}</dt>
                <dd className={styles.statValue}>{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <dl className={styles.details}>
          {view.details.map((row) => (
            <div key={row.label} className={styles.detail}>
              <dt className={styles.detailLabel}>{row.label}</dt>
              <dd className={styles.detailValue}>{row.value}</dd>
            </div>
          ))}
        </dl>
        <div className={styles.actions}>
          <ButtonLink to={buildPetEditPath(petId)} label="Editar" variant="secondary" />
          <Button
            ref={deleteButtonRef}
            label="Excluir pet"
            variant="danger"
            onClick={remove.requestDelete}
          />
        </div>
        <ConfirmDialog
          isOpen={remove.isConfirmOpen}
          title={deletePetTitle(view.name)}
          description={DELETE_PET_DESCRIPTION}
          confirmLabel={DELETE_PET_CONFIRM}
          confirmVariant="danger"
          isConfirming={remove.isDeleting}
          onConfirm={remove.confirm}
          onCancel={remove.cancel}
          focusAfterCloseRef={deleteButtonRef}
        />
      </>
    );
  }

  return (
    <Page title={view?.name ?? DETAIL_FALLBACK_TITLE}>
      <p role="status" className={styles.notice}>
        {notice}
      </p>
      {content}
    </Page>
  );
}

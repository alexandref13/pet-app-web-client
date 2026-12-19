import { useEffect, useId, useRef, type MouseEvent } from 'react';
import { useNavigate, useParams } from 'react-router';

import { LoginPromptDialog } from '@/navigation/LoginPromptDialog';
import { paths } from '@/navigation/paths';
import { useAccountGate } from '@/navigation/use-account-gate';
import { Button } from '@/shared/components/Button/Button';
import { ButtonLink } from '@/shared/components/ButtonLink/ButtonLink';
import { EmptyState } from '@/shared/components/EmptyState/EmptyState';
import { ErrorState } from '@/shared/components/ErrorState/ErrorState';
import { MapPinIcon, StoreIcon } from '@/shared/components/Icon/icons';
import { Loading } from '@/shared/components/Loading/Loading';
import { Page } from '@/shared/components/Page/Page';

import { useStoreProfile } from '../../../controllers/use-store-profile';
import { useStoreServices } from '../../../controllers/use-store-services';
import {
  EMPTY_SERVICES_DESCRIPTION,
  EMPTY_SERVICES_TITLE,
  LOAD_MORE_SERVICES_LABEL,
  LOADING_SERVICES_LABEL,
  RETRY_LABEL,
  SERVICES_TITLE,
} from '../../../service/service-formatters';
import {
  BACK_TO_EXPLORE_LABEL,
  LOADING_STORE_LABEL,
  NOT_FOUND_MESSAGE,
  STORE_INFO_TITLE,
} from '../../../service/store-profile-formatters';
import { ServiceRow } from '../../components/ServiceRow/ServiceRow';
import { StoreContacts } from '../../components/StoreContacts/StoreContacts';
import { StoreCover } from '../../components/StoreCover/StoreCover';

import styles from './StoreProfilePage.module.css';

// Clique que o navegador trata sozinho (nova aba/janela, download, botão do meio): o link segue o comportamento nativo
function isModifiedClick(event: MouseEvent<HTMLAnchorElement>): boolean {
  return event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
}

// O foco se perdeu (o elemento focado saiu da tela): nada focado, o <body> ou o próprio <main>
function isFocusLost(): boolean {
  const active = document.activeElement;
  return active === null || active === document.body || active.tagName === 'MAIN';
}

// Perfil da loja (design v1 · 04, MOB-017/030): capa, endereço e contatos, serviços com "Agendar". Público: o
// visitante que agenda recebe o convite de login e volta para esta página depois de entrar (MOB-033 A2).
export function StoreProfilePage() {
  const { storeId = '' } = useParams<{ storeId: string }>();
  const navigate = useNavigate();
  const profile = useStoreProfile(storeId);
  const services = useStoreServices(storeId, profile.offersServices);
  const { requireAccount, dialogProps } = useAccountGate();
  const infoTitleId = useId();
  const servicesTitleId = useId();
  const notFoundTitleRef = useRef<HTMLHeadingElement>(null);
  const servicesListRef = useRef<HTMLUListElement>(null);
  // Índice da primeira linha da página pedida em "Mostrar mais" (alvo do foco se o botão sumir na última página)
  const firstNewRowRef = useRef<number | null>(null);

  // Loja indisponível no lugar do carregando (ou do "Tentar novamente"): o foco vai para a mensagem, sem roubar foco
  useEffect(() => {
    if (profile.isNotFound && isFocusLost()) notFoundTitleRef.current?.focus();
  }, [profile.isNotFound]);

  // A última página chegou e o "Mostrar mais" sumiu com o foco: o foco vai para o "Agendar" da 1ª linha nova
  const rowCount = services.items.length;
  const { hasMore } = services;
  useEffect(() => {
    const firstNew = firstNewRowRef.current;
    if (firstNew === null || rowCount <= firstNew) return;
    firstNewRowRef.current = null;
    if (hasMore || !isFocusLost()) return;
    servicesListRef.current?.children[firstNew]?.querySelector('a')?.focus();
  }, [rowCount, hasMore]);

  const onBook = (event: MouseEvent<HTMLAnchorElement>, to: string): void => {
    if (event.defaultPrevented || isModifiedClick(event)) return;
    event.preventDefault();
    // Safari não foca o link no clique: o convite devolve o foco a quem o abriu
    event.currentTarget.focus();
    requireAccount('booking', () => void navigate(to));
  };

  const loadMore = (): void => {
    firstNewRowRef.current = rowCount;
    services.loadMore();
  };

  const retryLoadMore = (): void => {
    firstNewRowRef.current = rowCount;
    services.retryLoadMore();
  };

  let servicesContent;
  if (!profile.offersServices || services.isEmpty) {
    servicesContent = (
      <EmptyState
        icon={<StoreIcon />}
        title={EMPTY_SERVICES_TITLE}
        description={EMPTY_SERVICES_DESCRIPTION}
        headingLevel={3}
      />
    );
  } else if (services.isStoreNotFound) {
    servicesContent = (
      <EmptyState
        icon={<StoreIcon />}
        title={NOT_FOUND_MESSAGE}
        headingLevel={3}
        action={<ButtonLink to={paths.explore} label={BACK_TO_EXPLORE_LABEL} variant="secondary" />}
      />
    );
  } else if (services.isError) {
    servicesContent = <ErrorState message={services.errorMessage} onRetry={services.retry} />;
  } else if (services.isLoading) {
    servicesContent = <Loading label={LOADING_SERVICES_LABEL} />;
  } else {
    servicesContent = (
      <>
        <ul ref={servicesListRef} className={styles.serviceList}>
          {services.items.map((service) => (
            <li key={service.id} className={styles.serviceItem}>
              <ServiceRow
                name={service.name}
                imageUrl={service.imageUrl}
                metaLabel={service.metaLabel}
                priceLabel={service.priceLabel}
                sizesLabel={service.sizesLabel}
                bookingTo={service.bookingTo}
                onBook={(event) => onBook(event, service.bookingTo)}
              />
            </li>
          ))}
        </ul>
        {services.isLoadMoreError ? (
          <p role="alert" className={styles.loadMoreError}>
            {services.errorMessage}
          </p>
        ) : null}
        {/* Um botão só (mesmo nó) para "Mostrar mais" e "Tentar novamente": o foco fica nele quando a página falha.
            Ocupado sem desabilitar (aria-disabled), para o foco não sair dele enquanto a página chega. */}
        {services.hasMore ? (
          <div className={styles.loadMore}>
            <Button
              label={services.isLoadMoreError ? RETRY_LABEL : LOAD_MORE_SERVICES_LABEL}
              variant="secondary"
              aria-busy={services.isLoadingMore || undefined}
              aria-disabled={services.isLoadingMore || undefined}
              onClick={services.isLoadMoreError ? retryLoadMore : loadMore}
            />
          </div>
        ) : null}
      </>
    );
  }

  const view = profile.view;
  let content;
  if (profile.isNotFound) {
    content = (
      <EmptyState
        icon={<StoreIcon />}
        title={NOT_FOUND_MESSAGE}
        titleRef={notFoundTitleRef}
        action={<ButtonLink to={paths.explore} label={BACK_TO_EXPLORE_LABEL} />}
      />
    );
  } else if (profile.isError) {
    content = <ErrorState message={profile.errorMessage} onRetry={profile.retry} />;
  } else if (!view) {
    content = <Loading label={LOADING_STORE_LABEL} />;
  } else {
    content = (
      <div className={styles.layout}>
        <div className={styles.cover}>
          <StoreCover key={view.imageUrl} url={view.imageUrl} />
        </div>
        <section className={styles.info} aria-labelledby={infoTitleId}>
          <h2 id={infoTitleId} className={styles.infoTitle}>
            {STORE_INFO_TITLE}
          </h2>
          <p className={styles.address}>
            <span className={styles.addressIcon} aria-hidden="true">
              <MapPinIcon />
            </span>
            <span className={styles.addressText}>{view.addressLabel}</span>
          </p>
          {view.contacts.length > 0 ? <StoreContacts contacts={view.contacts} /> : null}
        </section>
        <section className={styles.services} aria-labelledby={servicesTitleId}>
          <h2 id={servicesTitleId} className={styles.servicesTitle}>
            {SERVICES_TITLE}
          </h2>
          {/* Sempre montado: anuncia "N serviços" quando uma página é aplicada */}
          <p role="status" className="visually-hidden">
            {services.summary}
          </p>
          {servicesContent}
        </section>
      </div>
    );
  }

  return (
    <Page title={profile.pageTitle}>
      {content}
      <LoginPromptDialog {...dialogProps} />
    </Page>
  );
}

import { useId } from 'react';

import { Loading } from '@/shared/components/Loading/Loading';

import { SectionHeading } from '../SectionHeading/SectionHeading';

import styles from './SectionLoading.module.css';

type SectionLoadingProps = {
  title: string;
  loadingLabel: string;
};

// Seção com o título e o "Carregando…" enquanto o código dela chega (fallback do Suspense das seções da conta): o
// leitor de tela já ouve o mesmo título e o mesmo carregando da seção de verdade; aria-busy até ela chegar
export function SectionLoading({ title, loadingLabel }: SectionLoadingProps) {
  const titleId = useId();
  return (
    <section className={styles.section} aria-labelledby={titleId} aria-busy="true">
      <SectionHeading id={titleId} title={title} />
      <Loading label={loadingLabel} />
    </section>
  );
}
